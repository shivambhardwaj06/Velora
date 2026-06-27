import {
    doc,getDoc,setDoc,updateDoc
} from "firebase/firestore";
import { db } from "../firebase/firebase";
export const canUseAdvisor = async (uid)=>{
    const today = new Date().toISOString().split("T")[0];
    const ref = doc(db,"usage",uid);
    const snap = await getDoc(ref);
    if(!snap.exists()){
        await setDoc(ref,{
            date:today,
            count:1
        });
        return true;
    }
    const data = snap.data();
    // New day ---> reset counter
    if (data.date !== today){
        await updateDoc(ref,{
            date : today,
            count: 1
        });
        return true;
    }
    //Limit reached
    if(data.count>=2){
        return false;
    }
    // Increment usage
    await updateDoc(ref,{
        count:data.count+1
    });
    return true;

}