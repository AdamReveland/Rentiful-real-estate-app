"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import Sidebar from "@/components/AppSidebar";
import { NAVBAR_HEIGHT } from "@/lib/constants";
import React, { useEffect, useState } from "react";
import { useGetAuthUserQuery } from "@/state/api";
import { usePathname, useRouter } from "next/navigation";
import Navbar from "@/components/navbar";
import { setAppRouter } from "@/lib/redirectToSignIn";

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  // TODO : add frontend route protection based on user role
  const { data: authUser, isLoading: authLoading } = useGetAuthUserQuery();
  const router = useRouter();
  const pathname = usePathname();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setAppRouter(router);
  }, [router]);

  useEffect(() => {
    // Wait until the auth status is resolved before doing anything.
    if (authLoading) {
      return;
    }

    if (authUser?.userRole) {
      const userRole = authUser.userRole?.toLowerCase();
      if (
        (userRole === "manager" && pathname.startsWith("/tenants")) ||
        (userRole === "tenant" && pathname.startsWith("/managers"))
      ) {
        const destination =
          userRole === "manager"
            ? "/managers/properties"
            : "/tenants/favorites";
        router.push(destination, { scroll: false });
      } else {
        setIsLoading(false);
      }
    } else {
      // If there's no user, we are done loading.
      setIsLoading(false);
    }
  }, [authUser, authLoading, router, pathname]);

  if (authLoading || isLoading) return <>Loading...</>;
  if (!authUser?.userRole) return null;

  return (
    <SidebarProvider>
      <div className="min-h-screen w-full bg-primary-100">
        <Navbar />
        <div style={{ marginTop: `${NAVBAR_HEIGHT}px` }}>
          <main className="flex">
            <Sidebar userType={authUser.userRole.toLowerCase()} />
            <div className="flex-grow transition-all duration-300">
              {children}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default DashboardLayout;
