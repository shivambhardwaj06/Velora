// VerifyNotice.jsx
import { MailCheck } from "lucide-react";
import Navbar from "../components/Navbar";
import { useEffect } from "react";
import { auth } from "../firebase/firebase";
import { useNavigate } from "react-router-dom";
const VerifyNotice = () => {
  const navigate = useNavigate();
  useEffect(()=>{
    const interval = setInterval(async()=>{
      if(!auth.currentUser) return;
      await auth.currentUser.reload();
      if(auth.currentUser.emailVerified){
        clearInterval(interval);
        navigate("/");
      }
    },3000);
    return ()=> clearInterval(interval);
  },[]);
  return (
    <>
    <Navbar/>
    <div className="min-h-[90vh]  bg-gradient-to-br from-[#f5f7fa] from-0% to-[#eef2f3] to-100% flex flex-col justify-center items-center ">
        <div className="flex w-full md:w-full flex-col justify-center items-center ">
        <MailCheck size={40} className="text-green-400"/>
      
        <h1 className="text-3xl font-bold text-Black">Verify Your Email</h1>
        <p className="text-grey-300 ">We've sent a verification link to your email address.</p>
        <p className="text-yellow-400 text-sm ">Check your Inbox,Promotions, or Spam/Junk folder.</p>
        <p className="p-4 text-sm text-grey-400" >After verification you'll be redirected automatically</p>
        </div>
    </div>
    </>
  );
};

export default VerifyNotice;