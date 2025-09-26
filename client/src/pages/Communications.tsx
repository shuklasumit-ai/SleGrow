
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Search, MoreHorizontal, Plus, Mail, Phone, Calendar } from "lucide-react";
import { ImportDialog } from "@/components/common/ImportDialog";
import { AddCommunicationForm } from "@/components/communications/AddCommunicationForm";

interface Communication {
  id: string;
  leadName: string;
  type: "email" | "call" | "meeting";
  subject: string;
  date: string;
  status: "scheduled" | "completed" | "cancelled";
}

const mockCommunications: Communication[] = [
  {
    id: "1",
    leadName: "Acme Corp",
    type: "email",
    subject: "Proposal Follow-up",
    date: "2023-06-15",
    status: "completed",
  },
  {
    id: "2",
    leadName: "TechGiant Inc",
    type: "call",
    subject: "Initial Discussion",
    date: "2023-06-18",
    status: "completed",
  },
  {
    id: "3",
    leadName: "Startup Solutions",
    type: "meeting",
    subject: "Product Demo",
    date: "2023-06-20",
    status: "scheduled",
  },
  {
    id: "4",
    leadName: "Enterprise Ltd",
    type: "email",
    subject: "Quote Request",
    date: "2023-06-22",
    status: "scheduled",
  },
  {
    id: "5",
    leadName: "Global Services",
    type: "call",
    subject: "Follow-up Call",
    date: "2023-06-14",
    status: "cancelled",
  },
];

export default function Communications() {
  const [communications, setCommunications] = useState<Communication[]>(mockCommunications);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<string | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [newCommunicationOpen, setNewCommunicationOpen] = useState(false);

  const filteredCommunications = communications.filter((comm) => {
    const matchesSearch =
      searchQuery === "" ||
      comm.leadName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      comm.subject.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = !typeFilter || comm.type === typeFilter;
    const matchesStatus = !statusFilter || comm.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const getTypeIcon = (type: string) => {
    switch (type) {
      case "email":
        return <Mail className="h-4 w-4" />;
      case "call":
        return <Phone className="h-4 w-4" />;
      case "meeting":
        return <Calendar className="h-4 w-4" />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "scheduled":
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">Scheduled</Badge>;
      case "completed":
        return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
      case "cancelled":
        return <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">Cancelled</Badge>;
      default:
        return null;
    }
  };

  return (
    <AppLayout title="Communications">
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Search communications..."
                className="pl-8"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Select value={typeFilter || "all"} onValueChange={(value) => setTypeFilter(value === "all" ? undefined : value)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="call">Call</SelectItem>
                  <SelectItem value="meeting">Meeting</SelectItem>
                </SelectContent>
              </Select>
              <Select value={statusFilter || "all"} onValueChange={(value) => setStatusFilter(value === "all" ? undefined : value)}>
                <SelectTrigger className="w-[130px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setImportDialogOpen(true)}>
              Import Communications
            </Button>
            <Button onClick={() => setNewCommunicationOpen(true)}>
              <Plus className="h-4 w-4 mr-2" /> New Communication
            </Button>
          </div>
        </div>

        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Lead</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="hidden md:table-cell">Subject</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCommunications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    No communications found
                  </TableCell>
                </TableRow>
              ) : (
                filteredCommunications.map((comm) => (
                  <TableRow key={comm.id}>
                    <TableCell className="font-medium">{comm.leadName}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getTypeIcon(comm.type)}
                        <span className="capitalize hidden sm:inline">{comm.type}</span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{comm.subject}</TableCell>
                    <TableCell>{new Date(comm.date).toLocaleDateString()}</TableCell>
                    <TableCell>{getStatusBadge(comm.status)}</TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon">
                            <MoreHorizontal className="h-4 w-4" />
                            <span className="sr-only">Open menu</span>
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem>View details</DropdownMenuItem>
                          <DropdownMenuItem>Edit</DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600">Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      
      <ImportDialog 
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        title="Import Communications"
        entityType="communications"
      />
      
      <AddCommunicationForm
        open={newCommunicationOpen}
        onOpenChange={setNewCommunicationOpen}
      />
    </AppLayout>
  );
}
