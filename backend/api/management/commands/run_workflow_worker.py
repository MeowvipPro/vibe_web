"""Background worker that executes queued workflow runs.

Run as a plain host process alongside the dev server:

    python manage.py run_workflow_worker

Polls for queued WorkflowRun rows, claims one at a time (single-worker design to
avoid SQLite write contention), and executes its node graph via
api.workflow_runner.
"""
import time

from django.core.management.base import BaseCommand
from django.utils import timezone


class Command(BaseCommand):
    help = "Poll for queued workflow runs and execute their node graph."

    def add_arguments(self, parser):
        parser.add_argument("--interval", type=float, default=2.0,
                            help="Idle poll interval in seconds (default 2).")

    def handle(self, *args, **options):
        from api.models import WorkflowRun
        from api import workflow_runner

        interval = options["interval"]
        self.stdout.write(self.style.SUCCESS(
            "Workflow worker started — waiting for queued workflow runs (Ctrl+C to stop)."))

        try:
            while True:
                run = self._claim_next(WorkflowRun)
                if run is None:
                    time.sleep(interval)
                    continue
                self.stdout.write(
                    f"[run {run.id}] claimed (workflow #{run.workflow_id}) — executing")
                try:
                    workflow_runner.execute_run(run)
                except Exception as exc:  # last-resort guard; runner handles its own errors
                    self.stderr.write(f"[run {run.id}] unexpected error: {exc}")
                run.refresh_from_db()
                self.stdout.write(f"[run {run.id}] finished: {run.status}")
        except KeyboardInterrupt:
            self.stdout.write(self.style.WARNING("\nWorkflow worker stopped."))

    def _claim_next(self, WorkflowRun):
        """Atomically claim the oldest queued run by flipping it to Running."""
        run = WorkflowRun.objects.filter(status="Queued").order_by("id").first()
        if run is None:
            return None
        # Conditional update so only this process wins the claim.
        claimed = WorkflowRun.objects.filter(id=run.id, status="Queued").update(
            status="Running", started_at=timezone.now(),
        )
        if not claimed:
            return None
        run.refresh_from_db()
        return run
