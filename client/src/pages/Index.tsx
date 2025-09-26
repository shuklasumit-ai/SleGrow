
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowRight, 
  Shield, 
  Users, 
  TrendingUp, 
  BarChart3, 
  MessageSquare, 
  FileText, 
  Settings, 
  CheckCircle2,
  Star,
  Globe,
  Zap,
  Target,
  Clock
} from "lucide-react";

export default function Index() {
  const navigate = useNavigate();

  const handleGetStarted = () => {
    navigate("/dashboard");
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      {/* Professional Header */}
      <header className="sticky top-0 z-50 w-full border-b bg-white/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex justify-between items-center px-6 py-4">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 gradient-hero rounded-lg flex items-center justify-center">
              <Zap className="h-6 w-6 text-white" />
            </div>
            <div className="hero-title text-gray-900">LeadNexus</div>
          </div>
          
          <nav className="hidden md:flex items-center space-x-8">
            <a href="#features" className="text-gray-600 hover:text-blue-600 transition-colors font-medium" data-testid="link-features">Features</a>
            <a href="#benefits" className="text-gray-600 hover:text-blue-600 transition-colors font-medium" data-testid="link-benefits">Benefits</a>
            <a href="#pricing" className="text-gray-600 hover:text-blue-600 transition-colors font-medium" data-testid="link-pricing">Pricing</a>
            <Button 
              onClick={() => navigate("/login")} 
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg"
              data-testid="button-login"
            >
              Login
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </nav>
          
          {/* Mobile menu button */}
          <Button 
            variant="ghost" 
            className="md:hidden" 
            onClick={() => navigate("/login")}
            data-testid="button-mobile-login"
          >
            Login
          </Button>
        </div>
      </header>

      {/* Enterprise Hero Section */}
      <section className="relative overflow-hidden py-20 px-6">
        <div className="absolute inset-0 gradient-hero"></div>
        <div className="absolute inset-0 bg-black/20"></div>
        
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              {/* Trust Badges */}
              <div className="flex flex-wrap items-center gap-3 mb-8">
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  <Star className="h-3 w-3 mr-1" />
                  #1 CRM Platform
                </Badge>
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  <Users className="h-3 w-3 mr-1" />
                  10,000+ Users
                </Badge>
                <Badge variant="secondary" className="bg-white/20 text-white border-white/30">
                  <Shield className="h-3 w-3 mr-1" />
                  Enterprise Security
                </Badge>
              </div>
              
              <h1 className="hero-title text-white mb-6">
                Transform Your Sales Process with Enterprise CRM
              </h1>
              
              <p className="hero-subtitle text-white/90 mb-8 max-w-xl">
                LeadNexus is the comprehensive customer relationship management platform that helps sales teams capture, nurture, and convert leads with precision and efficiency.
              </p>
              
              {/* Key Benefits */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
                <div className="bg-green-600 p-4 rounded-lg text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <TrendingUp className="h-4 w-4 text-green-100" />
                    <span className="font-semibold text-sm text-white">40% Increase</span>
                  </div>
                  <p className="text-green-100 text-xs">in conversion rates</p>
                </div>
                
                <div className="bg-blue-600 p-4 rounded-lg text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="h-4 w-4 text-blue-100" />
                    <span className="font-semibold text-sm text-white">85% Faster</span>
                  </div>
                  <p className="text-blue-100 text-xs">lead response time</p>
                </div>
                
                <div className="bg-orange-600 p-4 rounded-lg text-white shadow-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-4 w-4 text-orange-100" />
                    <span className="font-semibold text-sm text-white">50% Less</span>
                  </div>
                  <p className="text-orange-100 text-xs">admin work</p>
                </div>
              </div>
              
              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  size="lg" 
                  onClick={handleGetStarted}
                  className="bg-white text-gray-900 hover:bg-gray-100 shadow-xl font-semibold"
                  data-testid="button-get-started"
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button 
                  size="lg" 
                  onClick={() => navigate("/dashboard")}
                  className="bg-white text-gray-900 hover:bg-gray-100 shadow-xl font-semibold"
                  data-testid="button-view-demo"
                >
                  View Live Demo
                  <BarChart3 className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </div>
            
            {/* Dashboard Preview */}
            <div className="lg:block hidden">
              <div className="relative">
                {/* Main Dashboard Card */}
                <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl shadow-2xl transform rotate-1 hover:rotate-0 transition-transform duration-300">
                  <div className="bg-white rounded-xl p-6 min-h-[400px] border-2 border-blue-200">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-xl font-semibold text-gray-900">Sales Dashboard</h3>
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        <span className="text-xs text-gray-600">Live Data</span>
                      </div>
                    </div>
                    
                    {/* Mock KPI Cards */}
                    <div className="grid grid-cols-2 gap-4 mb-6">
                      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                        <div className="text-2xl font-bold text-blue-600">$847K</div>
                        <div className="text-xs text-gray-600">Revenue MTD</div>
                      </div>
                      <div className="bg-purple-50 rounded-lg p-4 border border-purple-200">
                        <div className="text-2xl font-bold text-purple-600">342</div>
                        <div className="text-xs text-gray-600">Active Leads</div>
                      </div>
                    </div>
                    
                    {/* Mock Chart with visible bars */}
                    <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                      <div className="flex items-end justify-between h-20 gap-2 mb-2">
                        <div className="bg-blue-400 w-4 h-12 rounded-t"></div>
                        <div className="bg-blue-500 w-4 h-16 rounded-t"></div>
                        <div className="bg-blue-600 w-4 h-20 rounded-t"></div>
                        <div className="bg-purple-400 w-4 h-10 rounded-t"></div>
                        <div className="bg-purple-500 w-4 h-14 rounded-t"></div>
                        <div className="bg-purple-600 w-4 h-18 rounded-t"></div>
                      </div>
                      <span className="text-xs text-gray-600">📈 Sales Performance</span>
                    </div>
                  </div>
                </div>
                
                {/* Analytics Overlay */}
                <div className="absolute -bottom-8 -right-8 bg-white/10 backdrop-blur-md border border-white/20 p-4 rounded-xl shadow-xl transform -rotate-2 hover:rotate-0 transition-transform duration-300">
                  <div className="bg-white rounded-lg p-4 border-2 border-purple-200">
                    <div className="text-lg font-bold text-purple-600">24.5%</div>
                    <div className="text-xs text-gray-600">Conversion Rate</div>
                    <div className="flex items-center gap-1 mt-1">
                      <TrendingUp className="h-3 w-3 text-blue-500" />
                      <span className="text-xs text-blue-600">+12%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <div className="flex justify-center mb-4">
              <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-200">
                <Zap className="h-3 w-3 mr-1" />
                Powerful Features
              </Badge>
            </div>
            <h2 className="section-title mb-4 text-gray-900">Everything You Need to Close More Deals</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">
              Our comprehensive CRM platform provides all the tools your sales team needs to manage leads, track performance, and drive revenue growth.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="elevated-card bg-white p-6 rounded-xl border border-gray-100">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-semibold mb-3 text-gray-900">Lead Capturing</h3>
              <p className="text-gray-600 text-sm">
                Capture leads from multiple sources and automatically organize them for quick follow-up and nurturing.
              </p>
            </div>
            
            <div className="elevated-card bg-white p-6 rounded-xl border border-gray-100">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold mb-3 text-gray-900">Sales Pipeline</h3>
              <p className="text-gray-600 text-sm">
                Track every lead through a customizable pipeline that reflects your unique sales process.
              </p>
            </div>
            
            <div className="elevated-card bg-white p-6 rounded-xl border border-gray-100">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4">
                <BarChart3 className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-semibold mb-3 text-gray-900">Analytics & Reporting</h3>
              <p className="text-gray-600 text-sm">
                Gain insights from powerful analytics to optimize your sales strategy and performance.
              </p>
            </div>
            
            <div className="elevated-card bg-white p-6 rounded-xl border border-gray-100">
              <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center mb-4">
                <MessageSquare className="w-6 h-6 text-orange-600" />
              </div>
              <h3 className="text-lg font-semibold mb-3 text-gray-900">Communication Tools</h3>
              <p className="text-gray-600 text-sm">
                Integrated email and calling capabilities to stay connected with your leads.
              </p>
            </div>
            
            <div className="elevated-card bg-white p-6 rounded-xl border border-gray-100">
              <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-indigo-600" />
              </div>
              <h3 className="text-lg font-semibold mb-3 text-gray-900">Quote Generation</h3>
              <p className="text-gray-600 text-sm">
                Create professional quotes and proposals directly within the platform.
              </p>
            </div>
            
            <div className="elevated-card bg-white p-6 rounded-xl border border-gray-100">
              <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center mb-4">
                <Settings className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="text-lg font-semibold mb-3 text-gray-900">Customizable Workflow</h3>
              <p className="text-gray-600 text-sm">
                Adapt the system to your unique sales process with customizable workflows.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="benefits" className="py-20 px-6 bg-gradient-to-br from-brand-blue/10 to-white">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4 text-brand-blue">Why Choose LeadNexus?</h2>
            <p className="text-lg text-brand-grey max-w-2xl mx-auto">
              Our platform is designed to help your sales team work smarter, not harder.
            </p>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white p-8 rounded-xl shadow-md">
              <h3 className="text-xl font-semibold mb-6 text-brand-blue">Boost Your Sales Productivity</h3>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Automate routine tasks to focus more time on selling</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Prioritize leads based on AI-powered scoring</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Track all communications in one centralized location</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Never miss a follow-up with automated reminders</span>
                </li>
              </ul>
            </div>
            
            <div className="bg-white p-8 rounded-xl shadow-md">
              <h3 className="text-xl font-semibold mb-6 text-brand-blue">Make Data-Driven Decisions</h3>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Real-time dashboards show key performance metrics</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Identify bottlenecks in your sales process</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Generate custom reports for stakeholders</span>
                </li>
                <li className="flex items-start">
                  <svg className="w-5 h-5 text-brand-orange mt-1 mr-2" fill="currentColor" viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>Forecast sales with greater accuracy</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand-blue py-16 px-6 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Transform Your Sales Process?</h2>
          <p className="text-lg mb-8 text-gray-200 max-w-2xl mx-auto">
            Join thousands of sales teams already using LeadNexus to capture, nurture, and convert more leads.
          </p>
          <Button 
            size="lg" 
            onClick={handleGetStarted}
            className="bg-brand-orange hover:bg-orange-600 text-white font-medium px-8 py-3 rounded-md"
          >
            Get Started Now <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="col-span-1 md:col-span-2">
              <div className="text-2xl font-bold mb-4">LeadNexus</div>
              <p className="text-gray-400 mb-6 max-w-md">
                The comprehensive sales and lead management system designed to help your team close more deals.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" clipRule="evenodd" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M8.29 20.251c7.547 0 11.675-6.253 11.675-11.675 0-.178 0-.355-.012-.53A8.348 8.348 0 0022 5.92a8.19 8.19 0 01-2.357.646 4.118 4.118 0 001.804-2.27 8.224 8.224 0 01-2.605.996 4.107 4.107 0 00-6.993 3.743 11.65 11.65 0 01-8.457-4.287 4.106 4.106 0 001.27 5.477A4.072 4.072 0 012.8 9.713v.052a4.105 4.105 0 003.292 4.022 4.095 4.095 0 01-1.853.07 4.108 4.108 0 003.834 2.85A8.233 8.233 0 012 18.407a11.616 11.616 0 006.29 1.84" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12.315 2c2.43 0 2.784.013 3.808.06 1.064.049 1.791.218 2.427.465a4.902 4.902 0 011.772 1.153 4.902 4.902 0 011.153 1.772c.247.636.416 1.363.465 2.427.048 1.067.06 1.407.06 4.123v.08c0 2.643-.012 2.987-.06 3.808-.049 1.064-.218 1.791-.465 2.427a4.902 4.902 0 01-1.153 1.772 4.902 4.902 0 01-1.772 1.153c-.636.247-1.363.416-2.427.465-1.067.048-1.407.06-4.123.06h-.08c-2.643 0-2.987-.012-3.808-.06-1.064-.049-1.791-.218-2.427-.465a4.902 4.902 0 01-1.772-1.153 4.902 4.902 0 01-1.153-1.772c-.247-.636-.416-1.363-.465-2.427-.047-1.024-.06-1.379-.06-3.808v-.63c0-2.43.013-2.784.06-3.808.049-1.064.218-1.791.465-2.427a4.902 4.902 0 011.153-1.772A4.902 4.902 0 015.45 2.525c.636-.247 1.363-.416 2.427-.465C8.901 2.013 9.256 2 11.685 2h.63zm-.081 1.802h-.468c-2.456 0-2.784.011-3.807.058-.975.045-1.504.207-1.857.344-.467.182-.8.398-1.15.748-.35.35-.566.683-.748 1.15-.137.353-.3.882-.344 1.857-.047 1.023-.058 1.351-.058 3.807v.468c0 2.456.011 2.784.058 3.807.045.975.207 1.504.344 1.857.182.466.399.8.748 1.15.35.35.683.566 1.15.748.353.137.882.3 1.857.344 1.054.048 1.37.058 4.041.058h.08c2.597 0 2.917-.01 3.96-.058.976-.045 1.505-.207 1.858-.344.466-.182.8-.398 1.15-.748.35-.35.566-.683.748-1.15.137-.353.3-.882.344-1.857.048-1.055.058-1.37.058-4.041v-.08c0-2.597-.01-2.917-.058-3.96-.045-.976-.207-1.505-.344-1.858a3.097 3.097 0 00-.748-1.15 3.098 3.098 0 00-1.15-.748c-.353-.137-.882-.3-1.857-.344-1.023-.047-1.351-.058-3.807-.058zM12 6.865a5.135 5.135 0 110 10.27 5.135 5.135 0 010-10.27zm0 1.802a3.333 3.333 0 100 6.666 3.333 3.333 0 000-6.666zm5.338-3.205a1.2 1.2 0 110 2.4 1.2 1.2 0 010-2.4z" clipRule="evenodd" />
                  </svg>
                </a>
                <a href="#" className="text-gray-400 hover:text-white">
                  <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
                  </svg>
                </a>
              </div>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4 text-lg">Product</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#features" className="hover:text-white">Features</a></li>
                <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
                <li><a href="#" className="hover:text-white">Integrations</a></li>
                <li><a href="#" className="hover:text-white">API</a></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-4 text-lg">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li><a href="#" className="hover:text-white">About Us</a></li>
                <li><a href="#" className="hover:text-white">Careers</a></li>
                <li><a href="#" className="hover:text-white">Blog</a></li>
                <li><a href="#" className="hover:text-white">Contact</a></li>
              </ul>
            </div>
          </div>
          
          <div className="mt-12 pt-8 border-t border-gray-800 text-gray-400 text-sm">
            <div className="flex flex-col md:flex-row justify-between">
              <div className="mb-4 md:mb-0">
                &copy; 2025 LeadNexus. All rights reserved.
              </div>
              <div className="space-x-4">
                <a href="#" className="hover:text-white">Privacy Policy</a>
                <a href="#" className="hover:text-white">Terms of Service</a>
                <a href="#" className="hover:text-white">Cookie Policy</a>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
