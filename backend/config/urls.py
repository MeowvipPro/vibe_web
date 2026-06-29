from django.urls import path, include
from django.conf import settings
from django.views.static import serve

urlpatterns = [
    path('api/', include('api.urls')),
    # Serve locally-stored media (used when MinIO is not configured).
    path('media/<path:path>', serve, {'document_root': settings.MEDIA_ROOT}),
]
