import {test,expect} from '@playwright/test';
test('notification worker denies unauthenticated requests',async({request})=>{const result=await request.post('/api/internal/contact-notifications');expect(result.status()).toBe(401)});
test('contact intake remains gated without activation',async({request,baseURL})=>{const result=await request.post('/api/contact-inquiries',{headers:{Origin:baseURL!},data:{name:'Sample',email:'',responseRequested:false,category:'general',message:'A synthetic question.'}});expect(result.status()).toBe(503)});
