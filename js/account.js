// Internal identifier only. No mail is sent or collected.
async function studyCredentials(name,password){
 const username=name.trim().toLowerCase();
 if(!/^[a-z0-9_]{3,32}$/.test(username))throw new Error('Invalid username');
 const utf8=new TextEncoder();
 const material=await crypto.subtle.importKey('raw',utf8.encode(password),'PBKDF2',false,['deriveBits']);
 const bytes=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:utf8.encode('wordstudio:v1:'+username),iterations:600000},material,256);
 return {email:username+'@accounts.wordstudio.invalid',password:btoa(String.fromCharCode(...new Uint8Array(bytes)))};
}
