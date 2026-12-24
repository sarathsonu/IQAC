from rest_framework.permissions import BasePermission


class IsCoordinatorOrAdmin(BasePermission):
    """Allows access to Audit Coordinators and Admins."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ('COORDINATOR', 'ADMIN')
        )


class IsDeanOrAdmin(BasePermission):
    """Allows access to Deans and Admins."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role in ('DEAN', 'ADMIN')
        )


class IsStaffUser(BasePermission):
    """Allows access only to Staff / Faculty users created by a Coordinator."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == 'STAFF'
            and request.user.created_by_id is not None
        )
