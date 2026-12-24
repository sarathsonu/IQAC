import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import CoordinatorAddFaculty from './pages/CoordinatorAddFaculty';
import CoordinatorAllTasks from './pages/CoordinatorAllTasks';
import CoordinatorApprovals from './pages/CoordinatorApprovals';
import CoordinatorAssignTask from './pages/CoordinatorAssignTask';
import CoordinatorChangePassword from './pages/CoordinatorChangePassword';
import CoordinatorCriterionProgress from './pages/CoordinatorCriterionProgress';
import CoordinatorDashboard from './pages/CoordinatorDashboard';
import CoordinatorDepartmentProgress from './pages/CoordinatorDepartmentProgress';
import CoordinatorEditFaculty from './pages/CoordinatorEditFaculty';
import CoordinatorEditTask from './pages/CoordinatorEditTask';
import CoordinatorFacultyManagement from './pages/CoordinatorFacultyManagement';
import CoordinatorFacultyProgress from './pages/CoordinatorFacultyProgress';
import CoordinatorMasterDashboard from './pages/CoordinatorMasterDashboard';
import CoordinatorNaacCriteria from './pages/CoordinatorNaacCriteria';
import CoordinatorNotifications from './pages/CoordinatorNotifications';
import CoordinatorReports from './pages/CoordinatorReports';
import CoordinatorRepository from './pages/CoordinatorRepository';
import CoordinatorSettings from './pages/CoordinatorSettings';
import DeanApprovalHistory from './pages/DeanApprovalHistory';
import DeanApprovals from './pages/DeanApprovals';
import DeanApprovedDocuments from './pages/DeanApprovedDocuments';
import DeanCoordinatorStatus from './pages/DeanCoordinatorStatus';
import DeanDashboard from './pages/DeanDashboard';
import DeanFacultyStatus from './pages/DeanFacultyStatus';
import DeanNotifications from './pages/DeanNotifications';
import DeanProfile from './pages/DeanProfile';
import DeanRejectedDocuments from './pages/DeanRejectedDocuments';
import ForgotPassword from './pages/ForgotPassword';
import Login from './pages/Login';
import Signup from './pages/Signup';
import StaffAssignedTasks from './pages/StaffAssignedTasks';
import StaffCompletedTasks from './pages/StaffCompletedTasks';
import StaffDashboard from './pages/StaffDashboard';
import StaffDocumentRepository from './pages/StaffDocumentRepository';
import StaffNotifications from './pages/StaffNotifications';
import StaffPendingTasks from './pages/StaffPendingTasks';
import StaffProfile from './pages/StaffProfile';
import StaffRejectedTasks from './pages/StaffRejectedTasks';
import StaffTaskDetail from './pages/StaffTaskDetail';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'COORDINATOR' || user.role === 'ADMIN') {
    return <Navigate to="/coordinator/dashboard" replace />;
  }
  if (user.role === 'DEAN') {
    return <Navigate to="/dean/dashboard" replace />;
  }
  return <Navigate to="/staff/dashboard" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RootRedirect />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Staff / Faculty Routes (Screens 04–11) */}
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/tasks"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffAssignedTasks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/tasks/:taskCode"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffTaskDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/completed"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffCompletedTasks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/pending"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffPendingTasks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/rejected"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffRejectedTasks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/repository"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffDocumentRepository />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/notifications"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffNotifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/profile"
            element={
              <ProtectedRoute allowedRoles={['STAFF']}>
                <StaffProfile />
              </ProtectedRoute>
            }
          />

          {/* Coordinator Routes (Screens 12–29) */}
          <Route
            path="/coordinator/dashboard"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/faculty"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorFacultyManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/faculty/new"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorAddFaculty />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/faculty/:id/edit"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorEditFaculty />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/assign"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorAssignTask />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/tasks"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorAllTasks />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/tasks/:taskId/edit"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorEditTask />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/master"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorMasterDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/master/faculty/:id"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorFacultyProgress />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/master/departments"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorDepartmentProgress />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/criteria"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorNaacCriteria />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/criteria/:code"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorCriterionProgress />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/repository"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorRepository />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/reports"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorReports />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/notifications"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorNotifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/settings"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorSettings />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/settings/password"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorChangePassword />
              </ProtectedRoute>
            }
          />
          <Route
            path="/coordinator/approvals"
            element={
              <ProtectedRoute allowedRoles={['COORDINATOR', 'ADMIN']}>
                <CoordinatorApprovals />
              </ProtectedRoute>
            }
          />

          {/* Dean Routes (Screens 30–36) */}
          <Route
            path="/dean/dashboard"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/approvals"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanApprovals />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/approved"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanApprovedDocuments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/rejected"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanRejectedDocuments />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/coordinator-status"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanCoordinatorStatus />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/faculty-status"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanFacultyStatus />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/history"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanApprovalHistory />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/notifications"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanNotifications />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dean/profile"
            element={
              <ProtectedRoute allowedRoles={['DEAN', 'ADMIN']}>
                <DeanProfile />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
