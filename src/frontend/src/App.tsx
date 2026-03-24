import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { Loader2 } from "lucide-react";
import { createContext, useContext, useState } from "react";
import Layout from "./components/Layout";
import { useUserRole } from "./hooks/useData";
import { useInternetIdentity } from "./hooks/useInternetIdentity";
import BookingGrid from "./pages/BookingGrid";
import Dashboard from "./pages/Dashboard";
import Dealers from "./pages/Dealers";
import Users from "./pages/Users";
import Vehicles from "./pages/Vehicles";
import { type Page, UserRole } from "./types";

interface AppContextValue {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  role: UserRole;
}

export const AppContext = createContext<AppContextValue>({
  currentPage: "dashboard",
  setCurrentPage: () => {},
  role: UserRole.user,
});

export function useAppContext() {
  return useContext(AppContext);
}

const AudiRings = () => (
  <svg
    width="80"
    height="40"
    viewBox="0 0 160 60"
    fill="none"
    role="img"
    aria-label="Audi"
  >
    <title>Audi</title>
    <circle cx="20" cy="30" r="18" stroke="white" strokeWidth="4" fill="none" />
    <circle cx="53" cy="30" r="18" stroke="white" strokeWidth="4" fill="none" />
    <circle cx="86" cy="30" r="18" stroke="white" strokeWidth="4" fill="none" />
    <circle
      cx="119"
      cy="30"
      r="18"
      stroke="white"
      strokeWidth="4"
      fill="none"
    />
  </svg>
);

function LoginScreen() {
  const { login, isLoggingIn, isInitializing } = useInternetIdentity();

  return (
    <div className="min-h-screen bg-audi-dark flex items-center justify-center p-4">
      <div className="w-full max-w-sm text-center space-y-8">
        <div className="flex flex-col items-center gap-4">
          <AudiRings />
          <div>
            <h1 className="text-white text-2xl font-bold tracking-[0.2em] mt-2">
              AUDI
            </h1>
            <p className="text-muted-foreground text-sm tracking-[0.3em] mt-1">
              TEST DRIVE MANAGEMENT
            </p>
          </div>
        </div>

        <div className="bg-card border border-border rounded-md p-6 space-y-4">
          <p className="text-muted-foreground text-sm">
            Sign in to access the test drive management system.
          </p>
          <Button
            data-ocid="login.submit_button"
            onClick={login}
            disabled={isLoggingIn || isInitializing}
            className="w-full bg-audi-red hover:bg-audi-red/90 text-white font-medium py-5"
          >
            {isLoggingIn || isInitializing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Connecting...
              </>
            ) : (
              "Sign In"
            )}
          </Button>
        </div>

        <p className="text-muted-foreground text-xs">
          Powered by Internet Identity — secure, privacy-preserving login
        </p>
      </div>
    </div>
  );
}

function AppInner() {
  const [currentPage, setCurrentPage] = useState<Page>("dashboard");
  const { data: role = UserRole.user } = useUserRole();
  const { identity, isInitializing } = useInternetIdentity();

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-audi-dark flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-audi-red" />
      </div>
    );
  }

  if (!identity) {
    return <LoginScreen />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case "dashboard":
        return <Dashboard />;
      case "bookings":
        return <BookingGrid />;
      case "dealers":
        return <Dealers />;
      case "vehicles":
        return <Vehicles />;
      case "users":
        return <Users />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <AppContext.Provider value={{ currentPage, setCurrentPage, role }}>
      <Layout>{renderPage()}</Layout>
    </AppContext.Provider>
  );
}

export default function App() {
  return (
    <>
      <AppInner />
      <Toaster theme="dark" richColors />
    </>
  );
}
