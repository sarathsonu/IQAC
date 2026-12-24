from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    ChangePasswordView,
    CoordinatorFacultyDetailView,
    CoordinatorFacultyListCreateView,
    CoordinatorFacultyResetPasswordView,
    ForgotPasswordView,
    HealthCheckView,
    LoginView,
    MeView,
    RegisterView,
)

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='health-check'),
    path('auth/register/', RegisterView.as_view(), name='auth-register'),
    path('auth/login/', LoginView.as_view(), name='auth-login'),
    path('auth/token/refresh/', TokenRefreshView.as_view(), name='auth-token-refresh'),
    path('auth/me/', MeView.as_view(), name='auth-me'),
    path('auth/change-password/', ChangePasswordView.as_view(), name='auth-change-password'),
    path('auth/forgot-password/', ForgotPasswordView.as_view(), name='auth-forgot-password'),
    path('coordinator/faculty/', CoordinatorFacultyListCreateView.as_view(), name='coordinator-faculty-list'),
    path('coordinator/faculty/<int:pk>/', CoordinatorFacultyDetailView.as_view(), name='coordinator-faculty-detail'),
    path('coordinator/faculty/<int:pk>/reset-password/', CoordinatorFacultyResetPasswordView.as_view(), name='coordinator-faculty-reset-password'),
]
