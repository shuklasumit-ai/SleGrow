
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Provider } from "react-redux";
import store from "./store/store";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import AddLeadMultiStep from "./pages/AddLeadMultiStep";
import LeadDetail from "./pages/LeadDetail";
import EditLeadMultiStep from "./pages/EditLeadMultiStep";
import Products from "./pages/Products";
import Quotes from "./pages/Quotes";
import NewQuote from "./pages/NewQuote";
import QuoteDetail from "./pages/QuoteDetail";
import EditQuote from "./pages/EditQuote";
import Communications from "./pages/Communications";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import EmailSettings from "./pages/EmailSettings";
import { EmailInboxPage } from "./pages/EmailInboxPage";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import Accounts from "./pages/Accounts";
import CreateAccount from "./pages/CreateAccount";
import AccountDetail from "./pages/AccountDetail";
import AccountManagement from "./pages/AccountManagement";
import Contacts from "./pages/Contacts";
import CreateContact from "./pages/CreateContact";
import Users from "./pages/Users";
import Teams from "./pages/Teams";
import LeadStages from "./pages/LeadStages";
import ForgotPassword from "./pages/ForgotPassword";
import LoginWithOtp from "./pages/LoginWithOtp";
import FormBuilder from "./pages/FormBuilder";
import PublicForm from "./pages/PublicForm";
import InvitationAccept from "./pages/InvitationAccept";
import Profile from "./pages/Profile";
import MasterDataSetup from "./pages/MasterDataSetup";
import CreateProduct from "./pages/CreateProduct";
import EditProduct from "./pages/EditProduct";
import ProductDetail from "./pages/ProductDetail";
import PriceList from "./pages/PriceList";
import CustomFields from "./pages/CustomFields";
import LeadForms from "./pages/LeadForms";
import CreateLeadForm from "./pages/CreateLeadForm";
import EditLeadForm from "./pages/EditLeadForm";
import EditLeadFormTemplate from "./pages/EditLeadFormTemplate";
import GlobalLists from "./pages/GlobalLists";
import EmailTemplates from "./pages/EmailTemplates";
import LeadProgressionSetup from "./pages/LeadProgressionSetup";
import LeadAssignmentRules from "./pages/LeadAssignmentRules";
import { ActivityTemplates } from "./pages/ActivityTemplates";
import { CreateActivityTemplate } from "./pages/CreateActivityTemplate";
import { EditActivityTemplate } from "./pages/EditActivityTemplate";
import { Help } from "./pages/Help";
import ActivityTemplateDemo from "./pages/ActivityTemplateDemo";
import Documents from "./pages/Documents";
import DocumentSetup from "./pages/DocumentSetup";
import LeadPhaseSettings from "./pages/LeadPhaseSettings";
import Proposals from "./pages/Proposals";
import CreateProposal from "./pages/CreateProposal";
import EditProposal from "./pages/EditProposal";
import ProposalTemplates from "./pages/ProposalTemplates";
import CreateProposalTemplate from "./pages/CreateProposalTemplate";
import EditProposalTemplate from "./pages/EditProposalTemplate";
import PreviewProposalTemplate from "./pages/PreviewProposalTemplate";
import { FollowupTasks } from "./pages/FollowupTasks";
import Reports from "./pages/Reports";
import ReportViewer from "./pages/ReportViewer";
import GrowaiConfiguration from "./pages/GrowaiConfiguration";
import GrowaiPrompt from "./pages/GrowaiPrompt";
import DiscountManagement from "./pages/DiscountManagement";
import DiscountApprovals from "./pages/DiscountApprovals";
import QuoteApprovals from "./pages/QuoteApprovals";
import ProposalApprovals from "./pages/ProposalApprovals";
import ApprovalManagement from "./pages/ApprovalManagement";
import DiscountReports from "./pages/DiscountReports";
import GrowaiTest from "./pages/GrowaiTest";
import RoleManagement from "./pages/RoleManagement";
import { NotificationsPage } from "./pages/NotificationsPage";

import ProtectedRoute from "./lib/ProtectedRoute";
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: async ({ queryKey }) => {
        const token = localStorage.getItem('token');
        const headers: HeadersInit = {
          'Content-Type': 'application/json',
        };
        
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch(queryKey[0] as string, { headers });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        return response.json();
      },
    },
  },
});

const App = () => (
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/login-otp" element={<LoginWithOtp />} />
          <Route path="/forms/:id" element={<PublicForm />} />
          <Route path="/invitation/:token" element={<InvitationAccept />} />

            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/leads" element={<ProtectedRoute><Leads /></ProtectedRoute> } />
            <Route path="/leads/add" element={<ProtectedRoute><AddLeadMultiStep /></ProtectedRoute>} />
            <Route path="/leads/:id" element={<ProtectedRoute><LeadDetail /></ProtectedRoute>} />
            <Route path="/leads/:id/edit" element={<ProtectedRoute><EditLeadMultiStep /></ProtectedRoute>} />
            <Route path="/followup-tasks" element={<ProtectedRoute><FollowupTasks /></ProtectedRoute>} />
            <Route path="/products" element={<ProtectedRoute><Products /></ProtectedRoute>} />
            <Route path="/products/create" element={<ProtectedRoute><CreateProduct /></ProtectedRoute>} />
            <Route path="/products/:id" element={<ProtectedRoute><ProductDetail /></ProtectedRoute>} />
            <Route path="/products/:id/edit" element={<ProtectedRoute><EditProduct /></ProtectedRoute>} />
            <Route path="/price-list" element={<ProtectedRoute><PriceList /></ProtectedRoute>} />
            <Route path="/quotes" element={<ProtectedRoute><Quotes /></ProtectedRoute>} />
            <Route path="/quotes/new" element={<ProtectedRoute><NewQuote /></ProtectedRoute>} />
            <Route path="/quotes/:id" element={<ProtectedRoute><QuoteDetail /></ProtectedRoute>} />
            <Route path="/quotes/:id/edit" element={<ProtectedRoute><EditQuote /></ProtectedRoute>} />
            <Route path="/proposals" element={<ProtectedRoute><Proposals /></ProtectedRoute>} />
            <Route path="/proposals/create" element={<ProtectedRoute><CreateProposal /></ProtectedRoute>} />
            <Route path="/proposals/edit/:proposalId" element={<ProtectedRoute><EditProposal /></ProtectedRoute>} />
            <Route path="/proposal-templates" element={<ProtectedRoute><ProposalTemplates /></ProtectedRoute>} />
            <Route path="/proposal-templates/create" element={<ProtectedRoute><CreateProposalTemplate /></ProtectedRoute>} />
            <Route path="/proposal-templates/:id/edit" element={<ProtectedRoute><EditProposalTemplate /></ProtectedRoute>} />
            <Route path="/proposal-templates/:id/preview" element={<ProtectedRoute><PreviewProposalTemplate /></ProtectedRoute>} />
            <Route path="/communications" element={<ProtectedRoute><Communications /></ProtectedRoute>} />
            <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
            <Route path="/report-viewer" element={<ProtectedRoute><ReportViewer /></ProtectedRoute>} />
            <Route path="/accounts" element={<ProtectedRoute><Accounts /></ProtectedRoute>} />
            <Route path="/accounts/create" element={<ProtectedRoute><CreateAccount /></ProtectedRoute>} />
            <Route path="/accounts/:id" element={<ProtectedRoute><AccountDetail /></ProtectedRoute>} />
            <Route path="/account-management" element={<ProtectedRoute><AccountManagement /></ProtectedRoute>} />
            <Route path="/contacts" element={<ProtectedRoute><Contacts /></ProtectedRoute>} />
            <Route path="/contacts/create" element={<ProtectedRoute><CreateContact /></ProtectedRoute>} />
            <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
            <Route path="/teams" element={<ProtectedRoute><Teams /></ProtectedRoute>} />
            <Route path="/form-builder" element={<ProtectedRoute><FormBuilder /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/email-settings" element={<ProtectedRoute><EmailSettings /></ProtectedRoute>} />
            <Route path="/email-inbox" element={<ProtectedRoute><EmailInboxPage /></ProtectedRoute>} />
            <Route path="/lead-stages" element={<ProtectedRoute><LeadStages /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/master-data-setup" element={<ProtectedRoute><MasterDataSetup /></ProtectedRoute>} />
            <Route path="/setup/master-data" element={<ProtectedRoute><MasterDataSetup /></ProtectedRoute>} />
            <Route path="/custom-fields" element={<ProtectedRoute><CustomFields /></ProtectedRoute>} />
            <Route path="/activity-templates" element={<ProtectedRoute><ActivityTemplates /></ProtectedRoute>} />
            <Route path="/activity-templates/create" element={<ProtectedRoute><CreateActivityTemplate /></ProtectedRoute>} />
            <Route path="/activity-templates/:id/edit" element={<ProtectedRoute><EditActivityTemplate /></ProtectedRoute>} />
            <Route path="/activity-demo" element={<ProtectedRoute><ActivityTemplateDemo /></ProtectedRoute>} />
            <Route path="/lead-forms" element={<ProtectedRoute><LeadForms /></ProtectedRoute>} />
            <Route path="/lead-forms/create" element={<ProtectedRoute><CreateLeadForm /></ProtectedRoute>} />
            <Route path="/lead-forms/:id/edit" element={<ProtectedRoute><EditLeadForm /></ProtectedRoute>} />
            <Route path="/lead-forms/:id/edit-template" element={<ProtectedRoute><EditLeadFormTemplate /></ProtectedRoute>} />
            <Route path="/lead-forms/:id/preview" element={<ProtectedRoute><EditLeadFormTemplate /></ProtectedRoute>} />
            <Route path="/global-lists" element={<ProtectedRoute><GlobalLists /></ProtectedRoute>} />
            <Route path="/email-templates" element={<ProtectedRoute><EmailTemplates /></ProtectedRoute>} />
            <Route path="/lead-assignment-rules" element={<ProtectedRoute><LeadAssignmentRules /></ProtectedRoute>} />
            <Route path="/lead-phase-settings" element={<ProtectedRoute><LeadPhaseSettings /></ProtectedRoute>} />
            <Route path="/lead-progression-setup" element={<ProtectedRoute><LeadProgressionSetup /></ProtectedRoute>} />
            <Route path="/setup/lead-progression" element={<ProtectedRoute><LeadProgressionSetup /></ProtectedRoute>} />
            <Route path="/documents" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
            <Route path="/document-setup" element={<ProtectedRoute><DocumentSetup /></ProtectedRoute>} />
            <Route path="/document-management" element={<ProtectedRoute><Documents /></ProtectedRoute>} />
            <Route path="/help" element={<ProtectedRoute><Help /></ProtectedRoute>} />
            <Route path="/growai/test" element={<ProtectedRoute><GrowaiTest /></ProtectedRoute>} />
            <Route path="/growai/configuration" element={<ProtectedRoute><GrowaiConfiguration /></ProtectedRoute>} />
            <Route path="/growai/prompt" element={<ProtectedRoute><GrowaiPrompt /></ProtectedRoute>} />
            <Route path="/role-management" element={<ProtectedRoute><RoleManagement /></ProtectedRoute>} />
            <Route path="/discount-management" element={<ProtectedRoute><DiscountManagement /></ProtectedRoute>} />
            <Route path="/discount-approvals" element={<ProtectedRoute><DiscountApprovals /></ProtectedRoute>} />
            <Route path="/quote-approvals" element={<ProtectedRoute><QuoteApprovals /></ProtectedRoute>} />
            <Route path="/proposal-approvals" element={<ProtectedRoute><ProposalApprovals /></ProtectedRoute>} />
            <Route path="/approval-management" element={<ProtectedRoute><ApprovalManagement /></ProtectedRoute>} />
            <Route path="/approvals" element={<ProtectedRoute><ApprovalManagement /></ProtectedRoute>} />
            <Route path="/discount-reports" element={<ProtectedRoute><DiscountReports /></ProtectedRoute>} />
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />

          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
  </Provider>
);

export default App;
