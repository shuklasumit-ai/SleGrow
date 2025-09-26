
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { 
  Eye, 
  EyeOff, 
  Shield, 
  Users, 
  TrendingUp, 
  Lock, 
  CheckCircle,
  Star,
  Globe,
  Zap
} from "lucide-react";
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
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Panel - Brand Storytelling */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <div className="absolute inset-0 gradient-hero"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        
        <div className="relative z-10 flex flex-col justify-center px-12 py-16 text-white">
          <div className="max-w-md">
            <div className="mb-8">
              <Link to="/" className="cursor-pointer inline-block" data-testid="link-home">
                <h1 className="hero-title text-white mb-4">LeadNexus</h1>
              </Link>
              <p className="hero-subtitle text-white/90 mb-2">
                Enterprise CRM Platform
              </p>
              <p className="text-white/80 text-sm">
                Streamline your sales process, manage leads effectively, and drive business growth with our comprehensive CRM solution.
              </p>
            </div>
            
            {/* Trust Indicators */}
            <div className="space-y-6">
              <div>
                <h3 className="section-title text-white mb-4">Why Leading Companies Trust Us</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <Users className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-white">10,000+</div>
                      <div className="text-white/80 text-xs">Active Users</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <TrendingUp className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-white">99.9%</div>
                      <div className="text-white/80 text-xs">Uptime</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <Shield className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-white">Bank-Level</div>
                      <div className="text-white/80 text-xs">Security</div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-lg">
                      <Globe className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <div className="font-semibold text-white">50+</div>
                      <div className="text-white/80 text-xs">Countries</div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Customer Testimonial */}
              <div className="bg-white/10 backdrop-blur-md border border-blue-200/30 rounded-xl p-4">
                <div className="flex items-center gap-1 mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="h-3 w-3 text-blue-300 fill-current" />
                  ))}
                </div>
                <p className="text-white/90 text-sm mb-2">
                  "LeadNexus transformed our sales process. We've seen a 40% increase in conversion rates since implementation."
                </p>
                <div className="text-white/80 text-xs">
                  Sarah Johnson, Sales Director at TechCorp
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Right Panel - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md space-y-8">
          {/* Mobile Brand Header */}
          <div className="lg:hidden text-center">
            <Link to="/" className="cursor-pointer" data-testid="link-home-mobile">
              <h1 className="text-3xl font-bold text-brand-blue">LeadNexus</h1>
            </Link>
            <p className="mt-2 text-sm text-muted-foreground">
              Enterprise CRM Platform
            </p>
          </div>

          {/* Login Form */}
          <div className="glass-card bg-white p-8 rounded-2xl shadow-2xl border border-gray-100">
            <div className="mb-6">
              <h2 className="section-title text-gray-900 mb-2">Welcome Back</h2>
              <p className="text-muted-foreground text-sm">
                Sign in to your account to access your CRM dashboard
              </p>
            </div>
            
            {/* Security Badge */}
            <div className="flex items-center justify-center mb-6">
              <Badge variant="secondary" className="bg-green-50 text-green-700 border-green-200">
                <Lock className="h-3 w-3 mr-1" />
                Secure Login
              </Badge>
            </div>
            
            <form className="space-y-6" onSubmit={handleLogin}>
              <div className="space-y-2">
                <label htmlFor="username" className="text-sm font-medium text-gray-700">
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
                  className="h-12 px-4 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                  data-testid="input-username"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-medium text-gray-700">
                    Password
                  </label>
                  <Link 
                    to="/forgot-password" 
                    className="text-sm text-blue-600 hover:text-blue-500" 
                    data-testid="link-forgot-password"
                  >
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
                    className="h-12 px-4 pr-12 border-gray-200 focus:border-blue-500 focus:ring-blue-500"
                    data-testid="input-password"
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-4 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                    data-testid="button-toggle-password"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                    )}
                  </button>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 text-base bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg" 
                disabled={loader}
                data-testid="button-sign-in"
              >
                {loader ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Sign In
                  </>
                )}
              </Button>
            </form>
            
            {/* Trust Indicators */}
            <div className="mt-6 pt-6 border-t border-gray-100">
              <div className="flex items-center justify-center space-x-6 text-xs text-gray-500">
                <div className="flex items-center">
                  <CheckCircle className="h-3 w-3 text-green-500 mr-1" />
                  SSL Encrypted
                </div>
                <div className="flex items-center">
                  <Shield className="h-3 w-3 text-blue-500 mr-1" />
                  SOC2 Compliant
                </div>
                <div className="flex items-center">
                  <Globe className="h-3 w-3 text-purple-500 mr-1" />
                  GDPR Ready
                </div>
              </div>
            </div>
          </div>

          {/* Sign up link */}
          <div className="text-center">
            <p className="text-sm text-muted-foreground">
              Don't have an account?{" "}
              <Link 
                to="/register" 
                className="text-blue-600 hover:text-blue-500 font-medium" 
                data-testid="link-sign-up"
              >
                Sign up for free
              </Link>
            </p>
          </div>

          {/* Development Credentials */}
          <div className="text-center">
            <div className="glass-card bg-blue-50 border border-blue-200 p-4 rounded-xl">
              <p className="font-medium text-blue-800 mb-2 text-sm">Development Access:</p>
              <div className="text-blue-700 text-sm space-y-1">
                <div>Username: <span className="font-mono">superadmin</span></div>
                <div>Password: <span className="font-mono">superadmin123</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
