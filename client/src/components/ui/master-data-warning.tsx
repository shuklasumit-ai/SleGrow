import { AlertTriangle, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Link } from "react-router-dom";

interface MasterDataWarningProps {
  title: string;
  description: string;
  createPath: string;
  createButtonText: string;
  className?: string;
}

export function MasterDataWarning({
  title,
  description,
  createPath,
  createButtonText,
  className = "",
}: MasterDataWarningProps) {
  return (
    <Alert className={`border-yellow-200 bg-yellow-50 ${className}`}>
      <AlertTriangle className="h-4 w-4 text-yellow-600" />
      <AlertDescription className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="font-medium text-yellow-800">{title}</p>
          <p className="text-sm text-yellow-700">{description}</p>
        </div>
        <Link to={createPath}>
          <Button variant="outline" size="sm" className="ml-4 border-yellow-300 text-yellow-800 hover:bg-yellow-100">
            <Plus className="h-4 w-4 mr-1" />
            {createButtonText}
          </Button>
        </Link>
      </AlertDescription>
    </Alert>
  );
}

interface MasterDataValidationProps {
  dependencies: {
    data: any[];
    name: string;
    createPath: string;
    createButtonText: string;
  }[];
  children: React.ReactNode;
}

export function MasterDataValidation({ dependencies, children }: MasterDataValidationProps) {
  const missingDependencies = dependencies.filter(dep => !dep.data || dep.data.length === 0);

  if (missingDependencies.length > 0) {
    return (
      <div className="space-y-4">
        {missingDependencies.map((dep, index) => (
          <MasterDataWarning
            key={index}
            title={`No ${dep.name} Available`}
            description={`You need to set up ${dep.name.toLowerCase()} before creating products. This ensures proper categorization and data integrity.`}
            createPath={dep.createPath}
            createButtonText={dep.createButtonText}
          />
        ))}
        <div className="opacity-50 pointer-events-none">
          {children}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}