import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuLabel } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Plus, User, Building, Target } from "lucide-react";

interface FieldInsertionDropdownProps {
  availableFields?: {
    leads: string[];
    accounts: string[];
    contacts: string[];
  };
  onFieldInsert: (field: string) => void;
}

export default function FieldInsertionDropdown({ 
  availableFields, 
  onFieldInsert 
}: FieldInsertionDropdownProps) {
  if (!availableFields) return null;

  const handleFieldClick = (entityType: string, fieldName: string) => {
    const fieldPlaceholder = `{{${entityType}.${fieldName}}}`;
    onFieldInsert(fieldPlaceholder);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="gap-2 text-xs"
        >
          <Plus className="h-3 w-3" />
          Insert Field
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64 max-h-80 overflow-y-auto">
        <DropdownMenuLabel className="text-xs font-medium text-gray-500">
          Dynamic Fields
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        {/* Lead Fields */}
        <DropdownMenuLabel className="flex items-center gap-2 text-xs font-medium">
          <Target className="h-3 w-3 text-orange-500" />
          Lead Fields
        </DropdownMenuLabel>
        {availableFields.leads.map((field) => (
          <DropdownMenuItem 
            key={`leads.${field}`}
            onClick={() => handleFieldClick('leads', field)}
            className="text-xs cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span>{field}</span>
              <Badge variant="outline" className="text-xs px-1 py-0">
                {`{{leads.${field}}}`}
              </Badge>
            </div>
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        {/* Account Fields */}
        <DropdownMenuLabel className="flex items-center gap-2 text-xs font-medium">
          <Building className="h-3 w-3 text-blue-500" />
          Account Fields
        </DropdownMenuLabel>
        {availableFields.accounts.map((field) => (
          <DropdownMenuItem 
            key={`accounts.${field}`}
            onClick={() => handleFieldClick('accounts', field)}
            className="text-xs cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span>{field}</span>
              <Badge variant="outline" className="text-xs px-1 py-0">
                {`{{accounts.${field}}}`}
              </Badge>
            </div>
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        
        {/* Contact Fields */}
        <DropdownMenuLabel className="flex items-center gap-2 text-xs font-medium">
          <User className="h-3 w-3 text-green-500" />
          Contact Fields
        </DropdownMenuLabel>
        {availableFields.contacts.map((field) => (
          <DropdownMenuItem 
            key={`contacts.${field}`}
            onClick={() => handleFieldClick('contacts', field)}
            className="text-xs cursor-pointer"
          >
            <div className="flex items-center justify-between w-full">
              <span>{field}</span>
              <Badge variant="outline" className="text-xs px-1 py-0">
                {`{{contacts.${field}}}`}
              </Badge>
            </div>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}