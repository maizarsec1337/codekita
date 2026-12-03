import { Navigate, type RouteObject } from "react-router-dom";
import { MainLayout } from "@/layouts/main-layout";
import { DashboardLayout } from "@/layouts/dashboard-layout";
import { AdminLayout } from "@/layouts/admin-layout";
import { NotFoundPage } from "@/pages/not-found";
import { AdminProtectedRoute } from "@/components/admin-protected-route";
import { ForbiddenPage, ServerErrorPage, ServiceUnavailablePage } from "@/pages/error-page";
import { RouteErrorBoundary } from "@/components/route-error-boundary";

export const appRoutes: RouteObject[] = [
  {
    ErrorBoundary: RouteErrorBoundary,
    children: [
      {
        path: "/",
        Component: MainLayout,
        children: [
          { index: true, lazy: async () => ({ Component: (await import("@/pages/home")).HomePage }) },
          { path: "courses", lazy: async () => ({ Component: (await import("@/pages/courses")).CoursesPage }) },
          { path: "paths", lazy: async () => ({ Component: (await import("@/pages/paths")).PathsPage }) },
          { path: "paths/:slug", lazy: async () => ({ Component: (await import("@/pages/path-detail")).PathDetailPage }) },
          { path: "academy", lazy: async () => ({ Component: (await import("@/pages/community")).AcademyPage }) },
          { path: "labs", lazy: async () => ({ Component: (await import("@/pages/labs")).LabsPage }) },
          { path: "challenges", element: <Navigate to="/labs" replace /> },
          { path: "quiz/:quizId/take", lazy: async () => ({ Component: (await import("@/pages/quiz-take")).QuizTakePage }) },
          { path: "leaderboard", lazy: async () => ({ Component: (await import("@/pages/community")).LeaderboardPage }) },
          { path: "login", lazy: async () => ({ Component: (await import("@/pages/login")).LoginPage }) },
          { path: "change-password", lazy: async () => ({ Component: (await import("@/pages/change-password")).ChangePasswordPage }) },
          { path: "register", lazy: async () => ({ Component: (await import("@/pages/register")).RegisterPage }) },
          {
            path: "admin/dashboard",
            lazy: async () => {
              const { AdminDashboardPage } = await import("@/pages/admin-dashboard");
              return { Component: () => <AdminProtectedRoute><AdminLayout><AdminDashboardPage /></AdminLayout></AdminProtectedRoute> };
            },
          },
          { path: "admin-dashboard", element: <Navigate to="/admin/dashboard" replace /> },
          { path: "admin", element: <Navigate to="/admin/dashboard" replace /> },
          {
            path: "admin/assessment-results",
            lazy: async () => {
              const { AdminAssessmentResultsPage } = await import("@/pages/admin-assessment-results");
              return { Component: () => <AdminProtectedRoute><AdminLayout><AdminAssessmentResultsPage /></AdminLayout></AdminProtectedRoute> };
            },
          },
          {
            path: "admin/academy-status",
            lazy: async () => {
              const { AcademyStatusPage } = await import("@/pages/admin-academy-status");
              return { Component: () => <AdminProtectedRoute><AdminLayout><AcademyStatusPage /></AdminLayout></AdminProtectedRoute> };
            },
          },
          {
            path: "admin/courses",
            element: <Navigate to="/admin/dashboard#admin-curriculum" replace />,
          },
          {
            path: "admin/modules",
            element: <Navigate to="/admin/dashboard#admin-curriculum" replace />,
          },
          {
            path: "admin/questions",
            element: <Navigate to="/admin/dashboard#admin-curriculum" replace />,
          },
          {
            path: "admin/quizzes",
            element: <Navigate to="/admin/dashboard#admin-curriculum" replace />,
          },
          {
            path: "admin/users",
            element: <Navigate to="/admin/dashboard#admin-users" replace />,
          },
          {
            path: "admin/roles",
            element: <Navigate to="/admin/dashboard#admin-users" replace />,
          },
          {
            path: "admin/progress",
            element: <Navigate to="/admin/dashboard#admin-activity" replace />,
          },
          {
            path: "admin/statistics",
            element: <Navigate to="/admin/dashboard#admin-overview" replace />,
          },
          {
            path: "admin/settings",
            element: <Navigate to="/admin/dashboard#admin-settings" replace />,
          },
        ],
      },
      {
        Component: DashboardLayout,
        children: [
          { path: "/dashboard", lazy: async () => ({ Component: (await import("@/pages/dashboard")).DashboardPage }) },
          { path: "/dashboard/my-learning", lazy: async () => ({ Component: (await import("@/pages/learning-library")).LearningLibraryPage }) },
          { path: "/dashboard/modules", lazy: async () => ({ Component: (await import("@/pages/learning-library")).LearningLibraryPage }) },
          { path: "/learn/:moduleSlug/:sectionSlug", lazy: async () => ({ Component: (await import("@/pages/learn")).LearnPage }) },
          { path: "/achievements", lazy: async () => ({ Component: (await import("@/pages/learning-library")).AchievementsPage }) },
          { path: "/certificates", lazy: async () => ({ Component: (await import("@/pages/certificates")).CertificatesPage }) },
          { path: "/profile", lazy: async () => ({ Component: (await import("@/pages/account")).ProfilePage }) },
          { path: "/settings", lazy: async () => ({ Component: (await import("@/pages/account")).SettingsPage }) },
        ],
      },
      { path: "/403", Component: ForbiddenPage },
      { path: "/404", Component: NotFoundPage },
      { path: "/500", Component: ServerErrorPage },
      { path: "/503", Component: ServiceUnavailablePage },
      { path: "*", Component: NotFoundPage },
    ],
  },
];
