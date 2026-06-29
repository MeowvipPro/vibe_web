"""Idempotently seed demo tickets so the board isn't empty."""
from django.core.management.base import BaseCommand
from django.utils import timezone
from api.models import Ticket, TicketRun


SEED = [
    {
        "title": "Add a CONTRIBUTING.md with setup steps",
        "description": (
            "Create a CONTRIBUTING.md at the repo root that documents how to run "
            "the backend (Django) and frontend (Vite) locally."
        ),
        "type": "Task",
        "priority": "Medium",
        "labels": ["docs"],
        "status": "Open",
    },
    {
        "title": "Fix typo in README quick-start",
        "description": "Correct the small typo in the README Docker quick-start section.",
        "type": "Bug",
        "priority": "Low",
        "labels": ["docs", "good-first-issue"],
        "status": "Done",
        "run": {
            "summary": "Fixed the typo in README.md quick-start and verified the diff.",
            "files_changed": ["README.md"],
            "diff": "--- a/README.md\n+++ b/README.md\n@@\n-docker compsoe up\n+docker compose up\n",
        },
    },
]


class Command(BaseCommand):
    help = "Seed demo tickets (idempotent)."

    def handle(self, *args, **options):
        created = 0
        for spec in SEED:
            if Ticket.objects.filter(title=spec["title"]).exists():
                self.stdout.write(f"  skip {spec['title']!r} (exists)")
                continue
            t = Ticket.objects.create(
                title=spec["title"],
                description=spec["description"],
                type=spec["type"],
                priority=spec["priority"],
                labels=spec["labels"],
                status=spec["status"],
            )
            run_spec = spec.get("run")
            if run_spec:
                now = timezone.now()
                TicketRun.objects.create(
                    ticket=t,
                    run_number=1,
                    status="Succeeded",
                    model="claude-sonnet-4-6",
                    result_summary=run_spec["summary"],
                    files_changed=run_spec["files_changed"],
                    diff=run_spec["diff"],
                    num_turns=4,
                    started_at=now,
                    finished_at=now,
                    log="[seed] illustrative completed run\n",
                )
            created += 1
            self.stdout.write(self.style.SUCCESS(f"  created {spec['title']!r}"))
        self.stdout.write(self.style.SUCCESS(f"Done. {created} ticket(s) seeded."))
