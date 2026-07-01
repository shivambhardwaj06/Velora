import { useState } from "react";
import { loginUser, googleLogin } from "../services/authService";
import { useNavigate, useLocation, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import "./Auth.css";
const Login = () => {
  const [email, setEmail] = useState("");
  const [error,setError]=useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from || "/";

  const handleAuthAction = async (actionFn) => {
    setError("");
    try {
      const result = await actionFn();
      if (!result.success) {
        setError(result.message);
        return;
      }
      if (!result.user.emailVerified) {
        navigate("/verify");
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err.message);
    }
  };
  const handleLogin = async () => {
    setError("");
    try {
      const res = await loginUser(email, password);

      if (!res.success){
        setError(res.message);
      }else{
        console.log("Logged in :",res.user);
        if (!res.user.emailVerified) {
          navigate("/verify");
        } else {
          navigate(from, { replace: true });
        }
      }
    } catch (err) {
      setError(err.message);
    }
  };
  return (
    <>
    <Navbar/>
    <div className="authContainer">
      <div className="auth-card">
        <h2>Welcome Back</h2>
        <input type="email" placeholder="Email" onChange={(e) => setEmail(e.target.value)} />
        <input type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} />
        {error && (<div className="bg-red-100 text-red-600 p-3 rounded-md mt-2">
          {error}
          </div>)}
        <button className="auth-btn main" onClick={handleLogin}>Login
        </button>

        <div className="divider"><span>OR</span></div>

        <button className="auth-btn google" onClick={() => handleAuthAction(googleLogin)}><img src="https://img.icons8.com/?size=100&id=17949&format=png&color=000000" alt="google" className="google_icon" width={"30px"} />
          Continue with Google
        </button>

        <p>Don't have an account? <Link to="/register">Register</Link></p>
      </div>
    </div>
    </>
  );
};

export default Login;