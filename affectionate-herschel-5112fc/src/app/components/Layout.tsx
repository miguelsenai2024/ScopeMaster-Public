import { Outlet } from "react-router";
import { useEffect, useState, useCallback } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";

export function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const savedFont = localStorage.getItem("scopemaster_font_family") || "Inter";
    const savedSize = localStorage.getItem("scopemaster_font_size") || "16";

    document.documentElement.style.setProperty("--font-size", `${savedSize}px`);
    document.documentElement.style.fontFamily =
      savedFont === "Inter"
        ? "Inter, sans-serif"
        : savedFont === "Roboto"
        ? "Roboto, sans-serif"
        : savedFont === "Outfit"
        ? "Outfit, sans-serif"
        : "serif";
  }, []);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const toggleSidebar = useCallback(() => setSidebarOpen((prev) => !prev), []);

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={closeSidebar}
        />
      )}

      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} />

      <div className="flex flex-1 flex-col overflow-hidden min-w-0">
        <Header onMenuClick={toggleSidebar} />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
