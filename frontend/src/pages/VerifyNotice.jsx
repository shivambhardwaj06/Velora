// VerifyNotice.jsx
import { MailCheck } from "lucide-react";
import Navbar from "../components/Navbar";
import { useEffect } from "react";
import { auth } from "../firebase/firebase";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
const VerifyNotice = () => {
  const navigate = useNavigate();
  const { reloadUser } = useAuth();
  useEffect(()=>{
    const interval = setInterval(async()=>{
      if(!auth.currentUser) return;
      await auth.currentUser.reload();
      if(auth.currentUser.emailVerified){
        clearInterval(interval);
        await reloadUser();
        navigate("/");
      }
    },3000);
    return ()=> clearInterval(interval);
  },[]);
  return (
    <>
    <div className="min-h-screen bg-gradient-to-br from-[#f5f7fa] from-0% to-[#eef2f3] to-100% flex flex-col ">

    <Navbar/>
      <div className="flex-1 flex justify-center items-center">
        <div className="self-center min-h-[350px] flex w-[90vw] md:w-3/4 text-center flex border rounded-3xl md:p-12 shadow-xl border-gray-100  bg-white/80 backdrop-blur-md flex-col justify-center items-center gap-4 ">
        <MailCheck size={40}  className="text-green-400"/>
      
        <h1 className="text-3xl font-bold text-black">Verify Your Email</h1>
        <p className="text-black-300 ">We've sent a verification link to your email address.</p>
        <p className="text-yellow-400 text-sm ">Check your Inbox,Promotions, or Spam/Junk folder.</p>
        <p className="p-4 text-sm text-black-400" >After verification you'll be redirected automatically</p>
        </div>
    </div>
    </div>
    </>
  );
};

export default VerifyNotice;