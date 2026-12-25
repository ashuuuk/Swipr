import { SecurityProvider } from "../components/AccountSecurity";
import { PolicyPage } from "../components/Policies";
import { profileSession } from "../services/session";
import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../firebase/config";
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation } from "react-router-dom";

import Splash from "../screens/Splash";
import Auth from "../screens/Auth";
import Login from "../screens/Login";
import Signup from "../screens/Signup";
import Home from "../screens/Home";
import VerifyEmail from "../screens/VerifyEmail";
import CompleteProfile from "../screens/CompleteProfile";
import Interests from "../screens/Interests";
import Preferences from "../screens/Preferences";
import ConnectSocials from "../screens/ConnectSocials";
import ReadyToConnect from "../screens/ReadyToConnect";
import HowItWorks from "../screens/HowItWorks";
import EnterSwipr from "../screens/EnterSwipr";
import CreateProject from "../screens/CreateProject";

function SignedInRoutes() {
  const [user, setUser] = useState(undefined);
  const { pathname, state } = useLocation();
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  if (user === undefined) return <p role="status">Restoring session…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.emailVerified) return <Navigate to="/verify-email" replace />;
  if (pathname === "/complete-profile" && state?.profileSession !== profileSession(user)) {
    return <Navigate to="/home" replace />;
  }
  return <SecurityProvider key={user.uid} user={user}><Outlet /></SecurityProvider>;
}

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {["privacy","terms","cookies","refunds","contact"].map(page =>
          <Route key={page} path={"/"+page} element={<PolicyPage page={page}/>}/>)}
        <Route path="/" element={<Splash />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route element={<SignedInRoutes />}>
          <Route path="/complete-profile" element={<CompleteProfile />} />
          <Route path="/interests" element={<Interests />} />
          <Route path="/preferences" element={<Preferences />} />
          <Route path="/connect-socials" element={<ConnectSocials />} />
          <Route path="/ready" element={<ReadyToConnect />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/enter-swipr" element={<EnterSwipr />} />
          <Route path="/profile" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/projects/new" element={<CreateProject />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}