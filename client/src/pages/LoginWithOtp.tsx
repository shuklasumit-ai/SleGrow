import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/components/ui/use-toast";
import { Link, useNavigate } from "react-router-dom";

export default function LoginWithOtp() {
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const demoOtp = "123456";

  const sendOtp = () => {
    if (!email) {
      toast({ variant: "destructive", title: "Invalid email", description: "Please enter your email first." });
      return;
    }
    setIsLoading(true);
    setTimeout(() => {
      toast({ title: "OTP sent", description: "An OTP has been sent to your email (demo: 123456)" });
      setIsLoading(false);
      setOtpSent(true);
    }, 1000);
  };

  const verifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp === demoOtp) {
      toast({ title: "Login successful", description: "Redirecting to dashboard..." });
      setTimeout(() => navigate("/dashboard"), 1500);
    } else {
      toast({ variant: "destructive", title: "Invalid OTP", description: "Please enter the correct OTP (demo: 123456)" });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md space-y-8 px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-brand-blue">LeadNexus</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Login with a one-time password (OTP)
          </p>
        </div>
        <div className="bg-white py-8 px-6 shadow rounded-lg space-y-6">
          {!otpSent ? (
            <form
              className="space-y-6"
              onSubmit={e => { e.preventDefault(); sendOtp(); }}
            >
              <div className="space-y-1">
                <label htmlFor="email" className="text-sm font-medium">
                  Email address
                </label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Sending OTP..." : "Send OTP"}
              </Button>
            </form>
          ) : (
            <form
              className="space-y-6"
              onSubmit={verifyOtp}
            >
              <div>
                <label className="text-sm font-medium block mb-1">
                  Enter OTP
                </label>
                <InputOTP
                  maxLength={6}
                  value={otp}
                  onChange={setOtp}
                  autoFocus
                  containerClassName="justify-center"
                >
                  <InputOTPGroup>
                    {[...Array(6)].map((_, i) => (
                      <InputOTPSlot key={i} index={i} />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <Button type="submit" className="w-full">
                Login
              </Button>
            </form>
          )}
        </div>
        <div className="text-center">
          <Link to="/login" className="text-sm text-blue-600 hover:text-blue-500">
            Back to Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}