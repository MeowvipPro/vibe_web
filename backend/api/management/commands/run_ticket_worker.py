"""Background worker that executes approved tickets with an autonomous agent.

Run as a plain host process alongside the dev server:

    python manage.py run_ticket_worker

Polls for queued TicketRun rows, claims one at a time (single-worker design to
avoid SQLite write contention), and drives the Claude agent via api.agent_runner.
"""
import time

from django.core.management.base import BaseCommand
from django.utils import timezone


class Command(BaseCommand):
    help = "Poll for queued ticket runs and execute them with the Claude agent."

    def add_arguments(self, parser):
        parser.add_argument("--interval", type=float, default=2.0,
                            help="Idle poll interval in seconds (default 2).")

    def handle(self, *args, **options):
        from api.models import TicketRun
        from api import agent_runner

        interval = options["interval"]
        self.stdout.write(self.style.SUCCESS(
            "Ticket worker started — waiting for queued runs (Ctrl+C to stop)."))

        try:
            while True:
                run = self._claim_next(TicketRun)
                if run is None:
                    time.sleep(interval)
                    continue
                self.stdout.write(f"[run {run.id}] claimed (ticket #{run.ticket_id}) — executing")
                try:
                    agent_runner.run_agent(run)
                except Exception as exc:  # last-resort guard; runner handles its own errors
                    self.stderr.write(f"[run {run.id}] unexpected error: {exc}")
                run.refresh_from_db()
                self.stdout.write(f"[run {run.id}] finished: {run.status}")
        except KeyboardInterrupt:
            self.stdout.write(self.style.WARNING("\nTicket worker stopped."))

    def _claim_next(self, TicketRun):
        """Atomically claim the oldest queued run by flipping it to Running."""
        run = TicketRun.objects.filter(status="Queued").order_by("id").first()
        if run is None:
            return None
        # Conditional update so only this process wins the claim.
        claimed = TicketRun.objects.filter(id=run.id, status="Queued").update(
            status="Running", started_at=timezone.now(),
        )
        if not claimed:
            return None
        run.refresh_from_db()
        run.ticket.status = "Running"
        run.ticket.save(update_fields=["status", "updated_at"])
        return run
