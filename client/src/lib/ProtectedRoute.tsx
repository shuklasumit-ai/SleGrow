import { useAppDispatch } from "@/hooks/redux-hooks";
import { user_reset } from "@/store/reducers/authReducer";
import { Navigate } from "react-router-dom";
import { PagePermissionWrapper } from "@/components/rbac/PagePermissionWrapper";

interface DecodedToken {
  exp: number;
  [key: string]: any; // in case you want to extract more from the token
}

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const dispatch = useAppDispatch()
  
  const token = localStorage.getItem("token"); // match your storage key
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  try {
    // Our tokens are base64 encoded JSON, not proper JWTs
    const decoded: DecodedToken = JSON.parse(atob(token));

    // Check if token is expired
    const isExpired = decoded.exp < Date.now();

    if (isExpired) {
      localStorage.removeItem("token"); // optional: clear expired token
      dispatch(user_reset())
      return <Navigate to="/login" replace />;
    }
  } catch (err) {
    // Token is invalid or decoding failed
    localStorage.removeItem("token");
    return <Navigate to="/login" replace />;
  }

  // Wrap with RBAC permission checking
  return (
    <PagePermissionWrapper>
      {children}
    </PagePermissionWrapper>
  );
};

export default ProtectedRoute;
