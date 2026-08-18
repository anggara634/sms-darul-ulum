import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import DashboardLayout from "@/components/DashboardLayout";
import ClassesPage from "@/pages/ClassesPage";
import AdminLoginPage from "@/pages/AdminLoginPage";
import DashboardPage from "@/pages/Home";
import GradesPage from "@/pages/GradesPage";
import LedgerPage from "@/pages/LedgerPage";
import NotFound from "@/pages/NotFound";
import RppPage from "@/pages/RppPage";
import StudentReportPage from "@/pages/StudentReportPage";
import StudentsPage from "@/pages/StudentsPage";
import TahfidzPage from "@/pages/TahfidzPage";
import TeachersPage from "@/pages/TeachersPage";
import TeacherProfilePage from "@/pages/TeacherProfilePage";
import ReportSettingsPage from "@/pages/ReportSettingsPage";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { AcademicYearProvider } from "./contexts/AcademicYearContext";
import { ThemeProvider } from "./contexts/ThemeContext";

function Shell({ children }: { children: React.ReactNode }) { return <DashboardLayout>{children}</DashboardLayout>; }

function Router() {
  return <Switch>
    <Route path="/admin/login" component={AdminLoginPage} />
    <Route path="/">{() => <Shell><DashboardPage /></Shell>}</Route>
    <Route path="/siswa">{() => <Shell><StudentsPage /></Shell>}</Route>
    <Route path="/kelas">{() => <Shell><ClassesPage /></Shell>}</Route>
    <Route path="/guru">{() => <Shell><TeachersPage /></Shell>}</Route>
    <Route path="/rpp">{() => <Shell><RppPage /></Shell>}</Route>
    <Route path="/nilai-akademis">{() => <Shell><GradesPage /></Shell>}</Route>
    <Route path="/leger">{() => <Shell><LedgerPage /></Shell>}</Route>
    <Route path="/rapor">{() => <Shell><StudentReportPage /></Shell>}</Route>
    <Route path="/nilai-tahfidz">{() => <Shell><TahfidzPage /></Shell>}</Route>
    <Route path="/profil">{() => <Shell><TeacherProfilePage /></Shell>}</Route>
    <Route path="/pengaturan-rapor">{() => <Shell><ReportSettingsPage /></Shell>}</Route>
    <Route path="/404" component={NotFound} />
    <Route component={NotFound} />
  </Switch>;
}

export default function App() { return <ErrorBoundary><ThemeProvider defaultTheme="light"><AcademicYearProvider><TooltipProvider><Toaster /><Router /></TooltipProvider></AcademicYearProvider></ThemeProvider></ErrorBoundary>; }
