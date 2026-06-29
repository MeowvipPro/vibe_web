from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0007_workflow_edges_workflow_nodes'),
    ]

    operations = [
        migrations.AddField(
            model_name='workflowrun',
            name='started_at',
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
