"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePLM, UserRole } from "@/lib/plm-context";
import { Mail, Lock, User, Boxes, Eye, EyeOff, Shield } from "lucide-react";
import "./auth.css"; // Import the custom CSS securely

export default function LoginPage() {
  const router = useRouter();
  const { login, signup } = usePLM();

  // State for toggling panels
  const [isToggled, setIsToggled] = useState(false);

  // Sign In State
  const [signInEmail, setSignInEmail] = useState("");
  const [signInPassword, setSignInPassword] = useState("");
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [signInError, setSignInError] = useState("");
  const [isSigningIn, setIsSigningIn] = useState(false);

  // Sign Up State
  const [signUpName, setSignUpName] = useState("");
  const [signUpEmail, setSignUpEmail] = useState("");
  const [signUpPassword, setSignUpPassword] = useState("");
  const [signUpRole, setSignUpRole] = useState<any>("Engineering User");
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);
  const [signUpError, setSignUpError] = useState("");
  const [isSigningUp, setIsSigningUp] = useState(false);

  // Dynamic Roles State
  interface RoleType { id: string; name: string; is_system: boolean; }
  const [availableRoles, setAvailableRoles] = useState<RoleType[]>([]);

  useEffect(() => {
    fetch("/api/roles")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAvailableRoles(data);
          // Set to the first role generically if not already set by default
        }
      })
      .catch(err => console.error("Failed to load roles:", err));
  }, []);

  // Handlers
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSigningIn(true);
    setSignInError("");

    const success = await login(signInEmail, signInPassword);
    if (success) {
      router.push("/dashboard");
    } else {
      setSignInError("Invalid email or password");
    }
    setIsSigningIn(false);
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSigningUp(true);
    setSignUpError("");

    const result = await signup(signUpName, signUpEmail, signUpPassword, signUpRole);
    if (result.success) {
      router.push("/dashboard");
    } else {
      setSignUpError(result.error || "Sign up failed");
    }
    setIsSigningUp(false);
  };

  return (
    <div className="login-page-container">
      <div className={`auth-wrapper ${isToggled ? "toggled" : ""}`}>
        {/* Animated Shapes */}
        <span className="background-shape"></span>
        <span className="secondary-shape"></span>

        {/* --- SIGN IN PANEL --- */}
        <div className="credentials-panel signin">
          <form onSubmit={handleSignIn} className="w-full">
            <h2 className="slide-element">Sign In</h2>
            {signInError && (
              <p className="slide-element text-sm text-red-400 text-center mt-2 font-medium">
                {signInError}
              </p>
            )}
            <div className="field-wrapper slide-element">
              <input
                type="email"
                required
                className={signInEmail ? "has-val" : ""}
                value={signInEmail}
                onChange={(e) => setSignInEmail(e.target.value)}
              />
              <label>Email</label>
              <i><Mail className="h-5 w-5" /></i>
            </div>
            <div className="field-wrapper slide-element">
              <input
                type={showSignInPassword ? "text" : "password"}
                required
                className={signInPassword ? "has-val" : ""}
                value={signInPassword}
                onChange={(e) => setSignInPassword(e.target.value)}
              />
              <label>Password</label>
              <i onClick={() => setShowSignInPassword(!showSignInPassword)}>
                {showSignInPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </i>
            </div>
            <div className="switch-link slide-element">
              <a
                href="#"
                className="register-trigger"
                onClick={(e) => {
                  e.preventDefault();
                  setSignInError("");
                  setIsToggled(true);
                }}
              >
                Don't have an account? Sign Up
              </a>
            </div>
            <button type="submit" className="submit-button slide-element" disabled={isSigningIn}>
              {isSigningIn ? "Signing in..." : "Login"}
            </button>
          </form>
        </div>

        {/* --- SIGN UP PANEL --- */}
        <div className="credentials-panel signup">
          <form onSubmit={handleSignUp} className="w-full">
            <h2 className="slide-element">Sign Up</h2>
            {signUpError && (
              <p className="slide-element text-sm text-red-400 text-center mt-2 font-medium">
                {signUpError}
              </p>
            )}
            <div className="field-wrapper slide-element">
              <input
                type="text"
                required
                className={signUpName ? "has-val" : ""}
                value={signUpName}
                onChange={(e) => setSignUpName(e.target.value)}
              />
              <label>Username</label>
              <i><User className="h-5 w-5" /></i>
            </div>
            <div className="field-wrapper slide-element">
              <input
                type="email"
                required
                className={signUpEmail ? "has-val" : ""}
                value={signUpEmail}
                onChange={(e) => setSignUpEmail(e.target.value)}
              />
              <label>Email</label>
              <i><Mail className="h-5 w-5" /></i>
            </div>
            <div className="field-wrapper slide-element">
              <input
                type={showSignUpPassword ? "text" : "password"}
                required
                className={signUpPassword ? "has-val" : ""}
                value={signUpPassword}
                onChange={(e) => setSignUpPassword(e.target.value)}
              />
              <label>Password</label>
              <i onClick={() => setShowSignUpPassword(!showSignUpPassword)}>
                {showSignUpPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </i>
            </div>
            <div className="field-wrapper slide-element">
              <select
                required
                className={signUpRole ? "has-val" : ""}
                value={signUpRole}
                onChange={(e) => setSignUpRole(e.target.value as any)}
              >
                {availableRoles.length > 0 ? (
                  availableRoles.map((role: any) => (
                    <option key={role.id} value={role.name}>{role.name}</option>
                  ))
                ) : (
                  <>
                    <option value="Engineering User">Engineering User</option>
                    <option value="Approver">Approver</option>
                    <option value="Operations User">Operations User</option>
                    <option value="Admin">Admin</option>
                  </>
                )}
              </select>
              <label>Role</label>
              <i><Shield className="h-5 w-5" /></i>
            </div>
            <div className="switch-link slide-element">
              <a
                href="#"
                className="login-trigger"
                onClick={(e) => {
                  e.preventDefault();
                  setSignUpError("");
                  setIsToggled(false);
                }}
              >
                Already have an account? Sign In
              </a>
            </div>
            <button type="submit" className="submit-button slide-element" disabled={isSigningUp}>
              {isSigningUp ? "Signing up..." : "Sign Up"}
            </button>
          </form>
        </div>

        {/* --- WELCOME TEXT FOR SIGN IN --- */}
        <div className="welcome-section signin">
          <h2 className="slide-element flex items-center justify-end gap-3">
            <Boxes className="h-8 w-8 text-gray-300" /> Welcome Back!
          </h2>
          <p className="slide-element mt-2 text-gray-300 font-medium tracking-wide">
            Enter your credentials to manage engineering changes
          </p>
        </div>

        {/* --- WELCOME TEXT FOR SIGN UP --- */}
        <div className="welcome-section signup">
          <h2 className="slide-element flex items-center gap-3">
            <Boxes className="h-8 w-8 text-gray-300" /> Hello, Friend!
          </h2>
          <p className="slide-element mt-2 text-gray-300 font-medium tracking-wide">
            Register to execute product lifecycle management with control
          </p>
        </div>
      </div>
    </div>
  );
}
