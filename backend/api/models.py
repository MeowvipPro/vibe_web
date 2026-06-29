import re
from django.db import models


VARIABLE_RE = re.compile(r"\{\{\s*([a-zA-Z_][a-zA-Z0-9_]*)\s*\}\}")


def extract_variables(text):
    """Return ordered, de-duplicated list of {{variable}} names in text."""
    seen = []
    for name in VARIABLE_RE.findall(text or ""):
        if name not in seen:
            seen.append(name)
    return seen


class Prompt(models.Model):
    """A named prompt. The actual content lives in immutable PromptVersion rows."""

    name = models.SlugField(max_length=120, unique=True)
    description = models.TextField(blank=True, default="")
    tags = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name

    @property
    def latest_version(self):
        return self.versions.order_by("-version").first()

    @property
    def active_version(self):
        return self.versions.filter(is_active=True).order_by("-version").first()

    @property
    def version_count(self):
        return self.versions.count()


class PromptVersion(models.Model):
    """An immutable snapshot of a prompt's content + parameters."""

    STATUS_CHOICES = [
        ("Draft", "Draft"),
        ("Active", "Active"),
        ("Archived", "Archived"),
    ]

    prompt = models.ForeignKey(Prompt, related_name="versions", on_delete=models.CASCADE)
    version = models.PositiveIntegerField()
    content = models.TextField(default="")
    model = models.CharField(max_length=120, default="GPT-4.1")
    variables = models.JSONField(default=list, blank=True)
    temperature = models.FloatField(default=0.7)
    max_tokens = models.PositiveIntegerField(default=1024)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Draft")
    is_active = models.BooleanField(default=False)
    commit_message = models.CharField(max_length=255, blank=True, default="")
    created_by = models.CharField(max_length=120, blank=True, default="system")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("prompt", "version")
        ordering = ["-version"]

    def __str__(self):
        return f"{self.prompt.name} v{self.version}"

    @property
    def tokens_estimate(self):
        # Rough heuristic: ~4 chars per token. Good enough for UI display.
        return max(1, len(self.content) // 4)

    def save(self, *args, **kwargs):
        self.variables = extract_variables(self.content)
        super().save(*args, **kwargs)


class Document(models.Model):
    """A logical document. All versions share the same name."""

    name = models.CharField(max_length=255)
    doc_type = models.CharField(max_length=20, default="pdf")  # pdf/docx/xlsx/txt
    uploader = models.CharField(max_length=120, default="Alex Johnson")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.name

    @property
    def current_version(self):
        return self.versions.order_by("-version").first()

    @property
    def version_count(self):
        return self.versions.count()


class DocumentVersion(models.Model):
    """An immutable snapshot of an uploaded file + its derived chunks."""

    STATUS_CHOICES = [
        ("Processing", "Processing"),
        ("Indexed", "Indexed"),
        ("Failed", "Failed"),
    ]

    document = models.ForeignKey(Document, related_name="versions", on_delete=models.CASCADE)
    version = models.PositiveIntegerField()
    storage_key = models.CharField(max_length=512)
    size_bytes = models.BigIntegerField(default=0)
    pages = models.PositiveIntegerField(default=0)
    chunk_count = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Processing")
    note = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("document", "version")
        ordering = ["-version"]

    def __str__(self):
        return f"{self.document.name} v{self.version}"


class DocumentChunk(models.Model):
    """A single retrievable chunk of text derived from a DocumentVersion."""

    version = models.ForeignKey(DocumentVersion, related_name="chunks", on_delete=models.CASCADE)
    index = models.PositiveIntegerField()
    text = models.TextField()
    token_estimate = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["index"]

    def __str__(self):
        return f"{self.version} #{self.index}"


class Conversation(models.Model):
    """A playground chat session. Holds the persisted message history (memory)."""

    title = models.CharField(max_length=200, default="New conversation")
    model = models.CharField(max_length=120, default="GPT-4.1")
    system_prompt = models.TextField(
        blank=True,
        default="You are a helpful enterprise AI assistant. Be concise, accurate, and professional.",
    )
    temperature = models.FloatField(default=0.7)
    max_tokens = models.PositiveIntegerField(default=2048)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.title

    @property
    def message_count(self):
        return self.messages.count()

    @property
    def preview(self):
        first_user = self.messages.filter(role="user").order_by("created_at").first()
        return (first_user.content[:80] if first_user else "")


class Dataset(models.Model):
    """A curated collection of records for RAG / training / evaluation.

    Records are human-labeled (annotation), and immutable snapshots are taken
    as DatasetVersion rows for reproducible data versioning.
    """

    KIND_CHOICES = [
        ("RAG", "RAG"),
        ("Training", "Training"),
        ("Evaluation", "Evaluation"),
    ]

    name = models.CharField(max_length=200, unique=True)
    description = models.TextField(blank=True, default="")
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default="Training")
    task = models.CharField(max_length=60, default="Generic")  # Classification/QA/NER/Summarization/Generic
    label_schema = models.JSONField(default=list, blank=True)  # allowed labels for annotation
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]

    def __str__(self):
        return self.name

    @property
    def record_count(self):
        return self.records.count()

    @property
    def labeled_count(self):
        return self.records.exclude(status="Unlabeled").count()

    @property
    def reviewed_count(self):
        return self.records.filter(status="Reviewed").count()

    @property
    def version_count(self):
        return self.versions.count()

    @property
    def progress(self):
        total = self.record_count
        return round(self.labeled_count / total * 100) if total else 0


class DatasetRecord(models.Model):
    """A single data item that can be human-labeled / annotated."""

    STATUS_CHOICES = [
        ("Unlabeled", "Unlabeled"),
        ("Labeled", "Labeled"),
        ("Reviewed", "Reviewed"),
    ]

    dataset = models.ForeignKey(Dataset, related_name="records", on_delete=models.CASCADE)
    input = models.TextField()                       # prompt / question / chunk text
    output = models.TextField(blank=True, default="")  # expected answer / completion
    label = models.CharField(max_length=120, blank=True, default="")  # human class label
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Unlabeled")
    annotator = models.CharField(max_length=120, blank=True, default="")
    source = models.CharField(max_length=120, blank=True, default="manual")  # manual/document/conversation
    meta = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.dataset.name} #{self.id}"


class DatasetVersion(models.Model):
    """An immutable snapshot of a dataset's records — reproducible data versioning."""

    dataset = models.ForeignKey(Dataset, related_name="versions", on_delete=models.CASCADE)
    version = models.PositiveIntegerField()
    note = models.CharField(max_length=255, blank=True, default="")
    record_count = models.PositiveIntegerField(default=0)
    labeled_count = models.PositiveIntegerField(default=0)
    snapshot = models.JSONField(default=list, blank=True)  # frozen copy of records
    created_by = models.CharField(max_length=120, blank=True, default="Alex Johnson")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("dataset", "version")
        ordering = ["-version"]

    def __str__(self):
        return f"{self.dataset.name} v{self.version}"


class ChatMessage(models.Model):
    """A single turn in a Conversation. The ordered set forms the model's memory."""

    ROLE_CHOICES = [
        ("user", "user"),
        ("assistant", "assistant"),
        ("system", "system"),
    ]

    conversation = models.ForeignKey(Conversation, related_name="messages", on_delete=models.CASCADE)
    role = models.CharField(max_length=12, choices=ROLE_CHOICES)
    content = models.TextField()
    model = models.CharField(max_length=120, blank=True, default="")
    tokens = models.PositiveIntegerField(default=0)
    trace_id = models.CharField(max_length=120, blank=True, default="")
    trace_url = models.CharField(max_length=512, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]

    def __str__(self):
        return f"{self.conversation_id}:{self.role}"
