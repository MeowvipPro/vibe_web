"""Idempotently seed demo prompts so the Prompt Registry isn't empty."""
from django.core.management.base import BaseCommand
from api.models import Prompt, PromptVersion


SEED = [
    {
        "name": "customer-support",
        "description": "Friendly customer support assistant.",
        "tags": ["support", "chat"],
        "model": "GPT-4.1",
        "versions": [
            ("You are a helpful customer support agent for {{company}}.\nAnswer the user's question politely.", "Initial version"),
            ("You are a helpful customer support agent for {{company}}.\nAnswer the user's question politely and concisely.\nIf you don't know, escalate to a human.", "Add escalation rule"),
            ("You are a senior customer support agent for {{company}}.\nGreet the {{customer_name}} warmly.\nAnswer politely and concisely. If unsure, escalate to a human and create a ticket.", "Personalize + ticketing"),
        ],
    },
    {
        "name": "invoice-extractor",
        "description": "Extract structured fields from invoices.",
        "tags": ["extraction", "documents"],
        "model": "Claude Sonnet 4.5",
        "versions": [
            ("Extract the vendor, amount and date from the following invoice:\n{{invoice_text}}", "Initial version"),
            ("Extract vendor, total_amount, invoice_date and line_items as JSON from:\n{{invoice_text}}\nReturn only valid JSON.", "Return JSON + line items"),
        ],
    },
    {
        "name": "code-reviewer",
        "description": "Reviews code diffs and suggests improvements.",
        "tags": ["code", "review"],
        "model": "GPT-4.1",
        "versions": [
            ("Review the following code diff and list issues:\n{{diff}}", "Initial version"),
        ],
    },
]


class Command(BaseCommand):
    help = "Seed demo prompts with multiple versions (idempotent)."

    def handle(self, *args, **options):
        created = 0
        for spec in SEED:
            if Prompt.objects.filter(name=spec["name"]).exists():
                self.stdout.write(f"  skip {spec['name']} (exists)")
                continue
            p = Prompt.objects.create(
                name=spec["name"],
                description=spec["description"],
                tags=spec["tags"],
            )
            total = len(spec["versions"])
            for i, (content, msg) in enumerate(spec["versions"], start=1):
                is_last = (i == total)
                PromptVersion.objects.create(
                    prompt=p,
                    version=i,
                    content=content,
                    model=spec["model"],
                    status="Active" if is_last else "Archived",
                    is_active=is_last,
                    commit_message=msg,
                    created_by="Alex Johnson",
                )
            created += 1
            self.stdout.write(self.style.SUCCESS(f"  created {spec['name']} ({total} versions)"))
        self.stdout.write(self.style.SUCCESS(f"Done. {created} prompt(s) seeded."))
