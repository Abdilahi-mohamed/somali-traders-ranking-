"use client";

import dynamic from "next/dynamic";

const RouterApp = dynamic(() => import("./router-app"), { ssr: false });

export default function ClientApp() {
  return <RouterApp />;
}
