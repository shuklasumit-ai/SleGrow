
import { useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useToast } from "@/components/ui/use-toast";
import { Link, useNavigate } from "react-router-dom";
import { useAppDispatch, useAppSelector } from "@/hooks/redux-hooks";
import { messageClear, otp_send, reset_password } from "@/store/reducers/authReducer";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [step, setStep] = useState<"email" | "otp" | "new-password" | "done">("email");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

    const { loader, errorMessage, successMessage, otpSendSuccessMessage, abc } = useAppSelector((state: any) => state.auth)
    const dispatch = useAppDispatch()

      useEffect(() => {
        console.log("msgggggggggg,", successMessage,otpSendSuccessMessage, errorMessage )
        if (otpSendSuccessMessage) {
          // toast.success(successMessage)
          console.log('otpSendSuccessMessage', otpSendSuccessMessage)
          toast({
            title: "OTP",
            description: otpSendSuccessMessage,
          });
          setStep("otp");
          dispatch(messageClear())
        }
        if (successMessage) {
          // toast.success(successMessage)
          toast({
            title: "success",
            description: successMessage,
          });
          setStep("done");  
          dispatch(messageClear())
          setTimeout(() => {
            navigate('/login')
          }, 1000)
        }
        if (errorMessage) {
          // toast.error(errorMessage)
          toast({
            variant: "destructive",
            title: "",
            description: errorMessage,
          });
          dispatch(messageClear())
        }
    
        // dispatch(messageClear())

        // if (userInfo) {
        //   navigate('/dashboard')
        // }
    
      }, [successMessage, errorMessage, otpSendSuccessMessage])
      
  const demoOtp = "123456";

  const sendOtp = () => {
    if (!email) {
      toast({ variant: "destructive", title: "Invalid email", description: "Please enter your email first." });
      return;
    }
    // setIsLoading(true);
    // setTimeout(() => {
    //   toast({ title: "OTP sent", description: "An OTP has been sent to your email (demo: 123456)" });
    //   setIsLoading(false);
    //   setStep("otp");
    // }, 1000);
    dispatch(otp_send({email: email, otpFor: 'forgototp'}))

  };

  // const verifyOtp = () => {
  //   if (otp === demoOtp) {
  //     setStep("new-password");
  //     toast({ title: "OTP verified", description: "Please set a new password." });
  //   } else {
  //     toast({ variant: "destructive", title: "Invalid OTP", description: "Please enter the correct OTP (demo: 123456)" });
  //   }
  // };

  const resetPassword = () => {
    if (!password) {
      toast({ variant: "destructive", title: "Missing password", description: "Please enter a new password." });
      return;
    }
    if (confirmPassword != password) {
      toast({ variant: "destructive", title: "Wrong password", description: "Please enter a same password." });
      return;
    }
    if (otp.length != 6) {
      toast({ variant: "destructive", title: "Invalid otp", description: "Please enter a valid otp." });
      return;
    }
    // setIsLoading(true);
    // setTimeout(() => {
    //   toast({ title: "Password reset successful", description: "You can now log in with your new password." });
    //   setIsLoading(false);
    //   setStep("done");
    //   setTimeout(() => navigate("/login"), 1500);
    // }, 1000);
    dispatch(reset_password({
      email: email,
      otp: otp,
      newPassword: password
    }))
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md space-y-8 px-4">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-brand-blue">LeadNexus</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Reset your password with OTP
          </p>
        </div>

        <div className="bg-white py-8 px-6 shadow rounded-lg space-y-6">
          {step === "email" && (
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
              <Button type="submit" className="w-full" disabled={loader}>
                {loader ? "Sending OTP..." : "Send OTP"}
              </Button>
            </form>
          )}

          {step === "otp" && (
            <form
              className="space-y-6"
              onSubmit={e => { e.preventDefault(); resetPassword(); }}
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
                  disabled
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="password" className="text-sm font-medium">
                  New Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="password" className="text-sm font-medium">
                  Confirm Password
                </label>
                <Input
                  id="confirmPassword"
                  type="password"
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <div className="w-full">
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
                      <InputOTPSlot key={i} index={i}
                        className="relative flex h-10 w-8 items-center justify-center border-y border-r border-input text-sm transition-all first:rounded-l-md first:border-l last:rounded-r-md"
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <Button type="submit" className="w-full" disabled={loader}>
                {loader ? "Resetting..." : "Reset Password"}
              </Button>
            </form>
          )}
          {/* {step === "new-password" && (
            <form
              className="space-y-6"
              onSubmit={e => { e.preventDefault(); resetPassword(); }}
            >
              <div className="space-y-1">
                <label htmlFor="password" className="text-sm font-medium">
                  New Password
                </label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Resetting..." : "Reset Password"}
              </Button>
            </form>
          )} */}
          {step === "done" && (
            <div className="text-center">
              <p className="text-green-600 font-medium">
                Password has been reset!
              </p>
              <p className="mt-2 text-sm">
                Redirecting to <Link to="/login" className="text-blue-600 underline">login</Link>...
              </p>
            </div>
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
