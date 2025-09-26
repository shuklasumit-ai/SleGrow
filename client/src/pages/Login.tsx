
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import { Eye, EyeOff } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useAppDispatch, useAppSelector } from './../hooks/redux-hooks'; // adjust path

import { messageClear, user_login } from "@/store/reducers/authReducer";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const navigate = useNavigate()
  const { loader, errorMessage, successMessage, userInfo } = useAppSelector((state: any) => state.auth)
  const dispatch = useAppDispatch()

  const [state, setState] = useState({
    username: '',
    password: ''
  })


  useEffect(() => {
    if (userInfo) {
      navigate('/dashboard');
    }
  }, [userInfo, navigate]);

  useEffect(() => {
    // Check if initial setup is needed
    const checkSetupStatus = async () => {
      try {
        const response = await fetch('/auth/setup-status');
        const data = await response.json();
        setNeedsSetup(data.needsSetup);
        setCheckingSetup(false);
      } catch (error) {
        console.error('Error checking setup status:', error);
        setCheckingSetup(false);
      }
    };
    
    checkSetupStatus();
  }, []);

  useEffect(() => {
    console.log("msgggggggggg,", successMessage, errorMessage, userInfo)
    if (successMessage) {
      // toast.success(successMessage)
      toast({
        title: successMessage,
        description: "Redirected to dashboard.",
      });
      dispatch(messageClear())
    }
    if (errorMessage) {
      // toast.error(errorMessage)
      toast({
        variant: "destructive",
        title: "Login failed",
        description: errorMessage,
      });
      dispatch(messageClear())
    }

    
    // if (userInfo) {
    //   navigate('/dashboard')
    // }

  }, [successMessage, errorMessage])


  // useEffect(() => {
  //   if (userInfo) {
  //     navigate('/dashboard')
  //   }
  // }, [userInfo])


  const createSuperAdmin = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/auth/create-superadmin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      const data = await response.json();
      
      if (data.success) {
        localStorage.setItem('token', data.token);
        toast({
          title: "Super admin created successfully",
          description: "You can now log in with username: superadmin, password: superadmin123",
        });
        setNeedsSetup(false);
        // Auto-login after super admin creation
        setTimeout(() => {
          navigate('/dashboard');
        }, 1000);
      } else {
        toast({
          variant: "destructive",
          title: "Error",
          description: data.message,
        });
      }
    } catch (error) {
      console.error('Error creating super admin:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create super admin",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const inputHandle = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("Event target:", {
      name: e.target.name,
      value: e.target.value
    });

    setState({
      ...state,
      [e.target.name]: e.target.value
    })
    console.log("state", state)
  }

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault()
    if (state.username && state.password) {
      dispatch(user_login({ username: state.username, password: state.password }))
    }
  }

  // const handleLogin = (e: React.FormEvent) => {
  //   e.preventDefault();
  //   setIsLoading(true);

  //   // Simulate authentication
  //   setTimeout(() => {
  //     // In a real app, this would be a proper authentication call
  //     if (state.email === "admin@example.com" && state.password === "password") {
  //       toast({
  //         title: "Login successful",
  //         description: "Redirecting to dashboard...",
  //       });
  //       window.location.href = "/dashboard";
  //     } else {
  //       toast({
  //         variant: "destructive",
  //         title: "Login failed",
  //         description: "Invalid email or password",
  //       });
  //       setIsLoading(false);
  //     }
  //   }, 1000);
  // };

  if (checkingSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-sm text-muted-foreground">Checking system status...</p>
        </div>
      </div>
    );
  }

  if (needsSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="w-full max-w-md space-y-8 px-4">
          <div className="text-center">
            <Link to="/" className="cursor-pointer">
              <h1 className="text-3xl font-bold text-brand-blue">LeadNexus</h1>
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              Initial Setup Required
            </p>
          </div>

          <div className="bg-white py-8 px-6 shadow rounded-lg">
            <div className="space-y-6">
              <div className="text-center">
                <h2 className="text-xl font-semibold text-gray-900 mb-2">Welcome to LeadNexus</h2>
                <p className="text-sm text-gray-600 mb-4">
                  The system is empty and needs initial setup. Click below to create the super admin account.
                </p>
                <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 mb-4">
                  <p className="text-sm text-yellow-800">
                    <strong>Super Admin Credentials:</strong><br />
                    Username: superadmin<br />
                    Password: superadmin123
                  </p>
                </div>
              </div>

              <Button 
                onClick={createSuperAdmin} 
                className="w-full" 
                disabled={isLoading}
              >
                {isLoading ? "Creating Super Admin..." : "Create Super Admin"}
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4 py-8">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
        <Link to="/" className="cursor-pointer">
          <h1 className="text-3xl font-bold text-brand-blue">LeadNexus</h1>
        </Link>
          <p className="mt-2 text-sm text-muted-foreground">
            Sign in to your account to manage your leads
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow rounded-lg w-full">
          <form className="space-y-6 w-full" onSubmit={handleLogin}>
            <div className="space-y-1">
              <label htmlFor="username" className="text-sm font-medium">
                Username or Email
              </label>
              <Input
                id="username"
                type="text"
                name="username"
                placeholder="Enter your username or email"
                value={state.username}
                onChange={inputHandle}
                required
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <Link to="/forgot-password" className="text-sm text-blue-600 hover:text-blue-500">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  placeholder="••••••••"
                  value={state.password}
                  onChange={inputHandle}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            <div className="w-full">
              <Button 
                type="submit" 
                className="w-full py-3 text-base min-h-[48px] touch-manipulation" 
                disabled={loader}
              >
                {loader ? "Signing in..." : "Sign in"}
              </Button>
            </div>
          </form>
        </div>

        <div className="text-center">
          <p className="text-sm text-muted-foreground">
            Don't have an account?{" "}
            <Link to="/register" className="text-blue-600 hover:text-blue-500">
              Sign up
            </Link>
          </p>
        </div>

        <div className="text-center text-xs text-muted-foreground">
          <div className="bg-blue-50 p-3 rounded-md">
            <p className="font-medium text-blue-800 mb-1">Default Credentials:</p>
            <p>superadmin / superadmin123</p>
          </div>
        </div>
      </div>
    </div>
  );
}
