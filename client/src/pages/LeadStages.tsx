
import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  PlusCircle, 
  Pencil,
  Save,
  X,
  GripVertical,
  Edit
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

// Sample lead stages
const defaultLeadStages = [
  { 
    id: "1", 
    name: "New", 
    color: "#3b82f6", 
    probability: 10,
    description: "Lead has been created but no action has been taken yet." 
  },
  { 
    id: "2", 
    name: "Contacted", 
    color: "#8b5cf6", 
    probability: 20,
    description: "Initial contact has been made with the lead." 
  },
  { 
    id: "3", 
    name: "Demo Scheduled", 
    color: "#eab308", 
    probability: 40,
    description: "A product/service demonstration has been scheduled." 
  },
  { 
    id: "4", 
    name: "Proposal Sent", 
    color: "#f97316", 
    probability: 65,
    description: "A formal proposal or quote has been sent to the lead." 
  },
  { 
    id: "5", 
    name: "Negotiation", 
    color: "#ec4899", 
    probability: 80,
    description: "In active negotiation phase with the lead." 
  },
  { 
    id: "6", 
    name: "Won", 
    color: "#22c55e", 
    probability: 100,
    description: "Lead has converted to a customer." 
  },
  { 
    id: "7", 
    name: "Lost", 
    color: "#ef4444", 
    probability: 0,
    description: "Lead has been lost or declined the offer." 
  }
];

// Sample data for Kanban view
const sampleLeads = [
  {
    id: "1",
    name: "Sarah Johnson",
    company: "Acme Corp",
    position: "CTO",
    value: 25000,
    status: "new",
    lastContact: "2025-04-01"
  },
  {
    id: "2",
    name: "Michael Smith",
    company: "XYZ Inc",
    position: "CEO",
    value: 50000,
    status: "contacted",
    lastContact: "2025-04-02"
  },
  {
    id: "3",
    name: "Robert Davis",
    company: "Global Solutions",
    position: "CIO",
    value: 75000,
    status: "demo",
    lastContact: "2025-04-03"
  },
  {
    id: "4",
    name: "Jennifer Lee",
    company: "Tech Innovators",
    position: "COO",
    value: 100000,
    status: "proposal",
    lastContact: "2025-04-04"
  },
  {
    id: "5",
    name: "David Wilson",
    company: "Future Systems",
    position: "CFO",
    value: 125000,
    status: "negotiation",
    lastContact: "2025-04-05"
  },
  {
    id: "6",
    name: "Emily Brown",
    company: "Quantum Data",
    position: "CTO",
    value: 150000,
    status: "won",
    lastContact: "2025-04-06"
  },
  {
    id: "7",
    name: "James Martin",
    company: "Digital Solutions",
    position: "Director",
    value: 30000,
    status: "lost",
    lastContact: "2025-04-07"
  },
  {
    id: "8",
    name: "Lisa Taylor",
    company: "Innovative Tech",
    position: "VP Sales",
    value: 45000,
    status: "new",
    lastContact: "2025-04-08"
  },
  {
    id: "9",
    name: "Thomas Wright",
    company: "Advanced Electronics",
    position: "CIO",
    value: 80000,
    status: "demo",
    lastContact: "2025-04-09"
  },
  {
    id: "10",
    name: "Patricia Moore",
    company: "Cloud Systems",
    position: "CEO",
    value: 120000,
    status: "proposal",
    lastContact: "2025-04-10"
  }
];

export default function LeadStages() {
  const [leadStages, setLeadStages] = useState([...defaultLeadStages]);
  const [openAddStage, setOpenAddStage] = useState(false);
  const [editingStageId, setEditingStageId] = useState<string | null>(null);
  const [editedStage, setEditedStage] = useState<{ name: string; color: string; probability: number; description: string }>({
    name: "",
    color: "#000000",
    probability: 0,
    description: ""
  });
  const [activeTab, setActiveTab] = useState<"list" | "kanban">("list");

  const handleEditStage = (stage: typeof leadStages[0]) => {
    setEditingStageId(stage.id);
    setEditedStage({
      name: stage.name,
      color: stage.color,
      probability: stage.probability,
      description: stage.description
    });
  };

  const handleSaveEdit = (id: string) => {
    setLeadStages(leadStages.map(stage => 
      stage.id === id ? { ...stage, ...editedStage } : stage
    ));
    setEditingStageId(null);
  };

  const handleCancelEdit = () => {
    setEditingStageId(null);
  };

  const handleAddStage = () => {
    const newStage = {
      id: `${leadStages.length + 1}`,
      name: editedStage.name,
      color: editedStage.color,
      probability: editedStage.probability,
      description: editedStage.description
    };
    setLeadStages([...leadStages, newStage]);
    setOpenAddStage(false);
    setEditedStage({
      name: "",
      color: "#000000",
      probability: 0,
      description: ""
    });
  };

  // Group leads by status for Kanban view
  const getLeadsByStatus = (status: string) => {
    return sampleLeads.filter(lead => lead.status === status);
  };

  return (
    <AppLayout title="Lead Stages">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center space-y-4 sm:space-y-0">
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold">Lead Stages</h1>
          </div>
          
          <div className="flex space-x-2">
            <Button 
              variant={activeTab === "list" ? "default" : "outline"}
              onClick={() => setActiveTab("list")}
            >
              List View
            </Button>
            <Button
              variant={activeTab === "kanban" ? "default" : "outline"}
              onClick={() => setActiveTab("kanban")}
            >
              Kanban View
            </Button>
          </div>
        </div>

        {activeTab === "list" && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Lead Stage Configuration</CardTitle>
              <Dialog open={openAddStage} onOpenChange={setOpenAddStage}>
                <DialogTrigger asChild>
                  <Button size="sm">
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Stage
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add New Lead Stage</DialogTitle>
                    <DialogDescription>
                      Create a new stage for the lead pipeline.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                      <label className="text-right">Name</label>
                      <Input 
                        className="col-span-3" 
                        value={editedStage.name}
                        onChange={(e) => setEditedStage({...editedStage, name: e.target.value})}
                        placeholder="Stage name" 
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <label className="text-right">Color</label>
                      <div className="col-span-3 flex items-center space-x-2">
                        <Input 
                          type="color" 
                          className="w-12 h-8 p-1" 
                          value={editedStage.color}
                          onChange={(e) => setEditedStage({...editedStage, color: e.target.value})}
                        />
                        <Input 
                          value={editedStage.color}
                          onChange={(e) => setEditedStage({...editedStage, color: e.target.value})}
                          placeholder="#FFFFFF" 
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <label className="text-right">Probability %</label>
                      <Input 
                        type="number" 
                        className="col-span-3" 
                        min="0"
                        max="100"
                        value={editedStage.probability}
                        onChange={(e) => setEditedStage({...editedStage, probability: parseInt(e.target.value) || 0})}
                        placeholder="Success probability" 
                      />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <label className="text-right">Description</label>
                      <textarea 
                        className="col-span-3 min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                        value={editedStage.description}
                        onChange={(e) => setEditedStage({...editedStage, description: e.target.value})}
                        placeholder="Stage description"
                      ></textarea>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpenAddStage(false)}>Cancel</Button>
                    <Button onClick={handleAddStage}>Add Stage</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead>Probability</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {leadStages.map((stage) => (
                    <TableRow key={stage.id}>
                      {editingStageId === stage.id ? (
                        <>
                          <TableCell>
                            <div className="flex items-center">
                              <GripVertical className="h-4 w-4 mr-2 text-muted-foreground" />
                              {stage.id}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input 
                              value={editedStage.name}
                              onChange={(e) => setEditedStage({...editedStage, name: e.target.value})}
                            />
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Input 
                                type="color" 
                                className="w-12 h-8 p-1" 
                                value={editedStage.color}
                                onChange={(e) => setEditedStage({...editedStage, color: e.target.value})}
                              />
                              <Input 
                                value={editedStage.color}
                                onChange={(e) => setEditedStage({...editedStage, color: e.target.value})}
                              />
                            </div>
                          </TableCell>
                          <TableCell>
                            <Input 
                              type="number" 
                              min="0"
                              max="100"
                              value={editedStage.probability}
                              onChange={(e) => setEditedStage({...editedStage, probability: parseInt(e.target.value) || 0})}
                            />
                          </TableCell>
                          <TableCell>
                            <textarea 
                              className="min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                              value={editedStage.description}
                              onChange={(e) => setEditedStage({...editedStage, description: e.target.value})}
                            ></textarea>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end space-x-1">
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={() => handleSaveEdit(stage.id)}
                              >
                                <Save className="h-4 w-4" />
                              </Button>
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                onClick={handleCancelEdit}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell>
                            <div className="flex items-center">
                              <GripVertical className="h-4 w-4 mr-2 text-muted-foreground" />
                              {stage.id}
                            </div>
                          </TableCell>
                          <TableCell>{stage.name}</TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <div 
                                className="w-4 h-4 rounded-full" 
                                style={{ backgroundColor: stage.color }}
                              ></div>
                              <span>{stage.color}</span>
                            </div>
                          </TableCell>
                          <TableCell>{stage.probability}%</TableCell>
                          <TableCell className="max-w-xs truncate">
                            {stage.description}
                          </TableCell>
                          <TableCell className="text-right">
                            <Button 
                              size="icon" 
                              variant="ghost" 
                              onClick={() => handleEditStage(stage)}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}

        {activeTab === "kanban" && (
          <div className="overflow-x-auto">
            <div className="min-w-fit grid grid-flow-col gap-4 pb-4">
              {leadStages.map((stage) => (
                <div key={stage.id} className="w-80">
                  <div 
                    className="rounded-t-md p-2 flex items-center justify-between" 
                    style={{ backgroundColor: `${stage.color}30` }}
                  >
                    <div className="flex items-center">
                      <div 
                        className="w-3 h-3 rounded-full mr-2" 
                        style={{ backgroundColor: stage.color }}
                      ></div>
                      <h3 className="font-semibold text-sm">
                        {stage.name}
                      </h3>
                    </div>
                    <Badge variant="outline" className="text-xs font-normal">
                      {getLeadsByStatus(stage.name.toLowerCase()).length}
                    </Badge>
                  </div>
                  <div className="bg-background border border-t-0 rounded-b-md h-[calc(100vh-250px)] overflow-y-auto p-2 space-y-2">
                    {getLeadsByStatus(stage.name.toLowerCase()).map((lead) => (
                      <div 
                        key={lead.id} 
                        className="border rounded-md p-3 bg-card shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div className="font-medium">{lead.name}</div>
                        <div className="text-xs text-muted-foreground">{lead.company}</div>
                        <div className="text-sm font-semibold mt-2">${lead.value.toLocaleString()}</div>
                        <div className="flex justify-end mt-2">
                          <Button variant="ghost" size="sm" className="h-7 text-xs" asChild>
                            <a href={`/leads/${lead.id}`}>View</a>
                          </Button>
                        </div>
                      </div>
                    ))}
                    {getLeadsByStatus(stage.name.toLowerCase()).length === 0 && (
                      <div className="flex items-center justify-center h-20 border border-dashed rounded-md">
                        <p className="text-sm text-muted-foreground">No leads in this stage</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  );
}
