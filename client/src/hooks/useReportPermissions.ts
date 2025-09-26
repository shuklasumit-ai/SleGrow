import { useQuery } from '@tanstack/react-query';

export function useReportPermissions() {
  // Get current user info
  const getCurrentUser = () => {
    const token = localStorage.getItem("token");
    if (!token) return null;
    try {
      return JSON.parse(atob(token));
    } catch {
      return null;
    }
  };

  const currentUser = getCurrentUser();

  // Fetch report permissions matrix
  const { data: reportPermissions, isLoading } = useQuery({
    queryKey: ['/api/report-permissions/matrix'],
    enabled: !!currentUser?.id,
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });

  // Function to check if user can access a specific report
  const canAccessReport = (reportId: number): boolean => {
    if (!currentUser || !reportPermissions) {
      return false;
    }

    // API returns structure: { roles: [], reports: [], matrix: [] }
    // The matrix has the actual permissions data
    if (!reportPermissions.matrix || reportPermissions.matrix.length === 0) {
      return false;
    }

    // Find user's role in the matrix data
    const roleMatrix = reportPermissions.matrix?.find((roleData: any) => 
      roleData.role?.name === currentUser.role
    );
    
    if (!roleMatrix || !roleMatrix.permissions) {
      return false;
    }

    // Check if user's role has permission for this report
    const permission = roleMatrix.permissions?.find((perm: any) => 
      perm.report?.id === reportId
    );
    
    const hasAccess = permission?.canAccess || false;
    return hasAccess;
  };

  // Function to get accessible reports from a list
  const filterAccessibleReports = (reports: any[]): any[] => {
    if (!currentUser || !reportPermissions) {
      return [];
    }

    // If the reports permissions API isn't working properly, return empty list
    if (!reportPermissions.roles || reportPermissions.roles.length === 0) {
      return [];
    }

    const filtered = reports.filter(report => canAccessReport(report.id));
    return filtered;
  };

  return {
    canAccessReport,
    filterAccessibleReports,
    isLoading,
    currentUser,
  };
}