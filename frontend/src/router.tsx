import { createBrowserRouter } from "react-router-dom";

import { Layout } from "./components/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { OrganizationsPage, OrganizationDetailPage } from "./pages/OrganizationsPage";
import { ContactsPage, ContactDetailPage } from "./pages/ContactsPage";
import { DealsPage, DealDetailPage } from "./pages/DealsPage";
import { PipelinePage } from "./pages/PipelinePage";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, Component: DashboardPage },
      { path: "organizations", Component: OrganizationsPage },
      { path: "organizations/:id", Component: OrganizationDetailPage },
      { path: "contacts", Component: ContactsPage },
      { path: "contacts/:id", Component: ContactDetailPage },
      { path: "deals", Component: DealsPage },
      { path: "deals/:id", Component: DealDetailPage },
      { path: "pipeline", Component: PipelinePage },
    ],
  },
]);
