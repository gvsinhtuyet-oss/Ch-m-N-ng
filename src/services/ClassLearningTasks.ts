import {fetchWithTimeout} from './NetworkService';

export interface ClassLearningTask {
  id:string; stationId:string; title:string; instructions:string; dueDate:string; createdAt:string; closedAt:string|null;
}
export interface TaskInput {
  stationId:string; title:string; instructions:string; dueDate:string; requestId:string;
}
async function request(path:string,method='GET',data?:unknown){
  const response=await fetchWithTimeout(path,{method,cache:'no-store',credentials:'same-origin',
    ...(data===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})});
  if(!response.headers.get('content-type')?.includes('application/json'))throw Error('Máy chủ nhiệm vụ chưa sẵn sàng.');
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Chưa thực hiện được yêu cầu. Vui lòng thử lại sau.');
  return result;
}
export const classLearningTasks={
  list:async(classId:string):Promise<{tasks:ClassLearningTask[];limit:number}>=>request('/api/teacher/learning-tasks?classId='+encodeURIComponent(classId)),
  create:async(classId:string,input:TaskInput):Promise<ClassLearningTask>=>(await request('/api/teacher/learning-tasks','POST',{classId,...input})).task,
  close:async(classId:string,id:string):Promise<ClassLearningTask>=>(await request('/api/teacher/learning-tasks','PUT',{classId,id,action:'close'})).task,
  student:async(syncCode:string):Promise<ClassLearningTask[]>=>(await request('/api/student/learning-tasks','POST',{syncCode})).tasks,
};
