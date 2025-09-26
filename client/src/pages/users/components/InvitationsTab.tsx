import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Mail, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import type { Invitation } from "../types";

interface InvitationsTabProps {
  invitations: Invitation[];
  isLoading: boolean;
}

export function InvitationsTab({ invitations, isLoading }: InvitationsTabProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [processingInvitations, setProcessingInvitations] = useState<Set<number>>(new Set());

  const resendInvitationMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingInvitations(prev => new Set(prev).add(id));
      const response = await fetch(`/api/invitations/${id}/resend`, {
        method: 'POST',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to resend invitation");
      }
      return { id, result: await response.json() };
    },
    onSuccess: (data) => {
      setProcessingInvitations(prev => {
        const newSet = new Set(prev);
        newSet.delete(data.id);
        return newSet;
      });
      toast({
        title: "Success",
        description: "Invitation resent successfully. The recipient will receive a new email with a fresh 3-day expiration period.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
    },
    onError: (error: any, id: number) => {
      setProcessingInvitations(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
      toast({
        title: "Error",
        description: error.message || "Failed to resend invitation",
        variant: "destructive",
      });
    },
  });

  const cancelInvitationMutation = useMutation({
    mutationFn: async (id: number) => {
      setProcessingInvitations(prev => new Set(prev).add(id));
      const response = await fetch(`/api/invitations/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Failed to cancel invitation");
      }
      return { id, result: await response.json() };
    },
    onSuccess: (data) => {
      setProcessingInvitations(prev => {
        const newSet = new Set(prev);
        newSet.delete(data.id);
        return newSet;
      });
      toast({
        title: "Success",
        description: "Invitation cancelled and removed from the system.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/invitations"] });
    },
    onError: (error: any, id: number) => {
      setProcessingInvitations(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
      toast({
        title: "Error",
        description: error.message || "Failed to cancel invitation",
        variant: "destructive",
      });
    },
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
      case "accepted":
        return <Badge className="bg-green-100 text-green-800">Accepted</Badge>;
      case "expired":
        return <Badge className="bg-red-100 text-red-800">Expired</Badge>;
      case "cancelled":
        return <Badge variant="secondary">Cancelled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString();
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="text-muted-foreground">Loading invitations...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invitee</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Expires</TableHead>
                <TableHead>Invited</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invitations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No pending invitations.
                  </TableCell>
                </TableRow>
              ) : (
                invitations.map((invitation) => (
                  <TableRow key={invitation.id}>
                    <TableCell>
                      <div>
                        <div className="font-medium">
                          {invitation.firstName} {invitation.lastName}
                        </div>
                        <div className="text-sm text-muted-foreground flex items-center">
                          <Mail className="h-3 w-3 mr-1" />
                          {invitation.email}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {invitation.role.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      </Badge>
                    </TableCell>
                    <TableCell>{getStatusBadge(invitation.status)}</TableCell>
                    <TableCell>
                      <div className="flex items-center text-sm">
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDate(invitation.expiresAt)}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {formatDate(invitation.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      {(invitation.status === "pending" || invitation.status === "expired") && (
                        <div className="flex gap-2 justify-end">
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => resendInvitationMutation.mutate(invitation.id)}
                            disabled={processingInvitations.has(invitation.id)}
                          >
                            <Mail className="h-3 w-3 mr-1" />
                            {processingInvitations.has(invitation.id) ? "Sending..." : "Resend"}
                          </Button>
                          {invitation.status === "pending" && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="text-red-600 hover:text-red-700"
                              onClick={() => cancelInvitationMutation.mutate(invitation.id)}
                              disabled={processingInvitations.has(invitation.id)}
                            >
                              <XCircle className="h-3 w-3 mr-1" />
                              {processingInvitations.has(invitation.id) ? "Cancelling..." : "Cancel"}
                            </Button>
                          )}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}