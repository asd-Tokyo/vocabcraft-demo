// Turn a trampoline's airborne heading by the same horizontal mouse or touch
// movement used to turn the camera. Speed and vertical trajectory stay fixed.
export function steerFlight(flight,angle){
 if(!flight||!Number.isFinite(angle))return flight;
 const c=Math.cos(angle),s=Math.sin(angle);
 return {...flight,vx:flight.vx*c-flight.vz*s,vz:flight.vx*s+flight.vz*c};
}
