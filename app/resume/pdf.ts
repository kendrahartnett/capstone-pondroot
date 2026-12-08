import {PDFDocument,StandardFonts,rgb,type PDFFont} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import type {ResumeBlock} from './export-model';
export async function makePdf(blocks:ResumeBlock[],compact=false){
 const response=await fetch('/fonts/resume-regular.woff',{signal:AbortSignal.timeout(15000)});if(!response.ok)throw new Error('The résumé font could not load. Try again.');
 const doc=await PDFDocument.create();doc.registerFontkit(fontkit);const font=await doc.embedFont(await response.arrayBuffer(),{subset:true});
 const supported=new Set(font.getCharacterSet());for(const b of blocks)for(const char of b.text){if(!/[\n\r\t]/.test(char)&&!supported.has(char.codePointAt(0)!))throw new Error('This PDF font cannot display a character in your résumé. Your text is unchanged. Edit the unsupported character and try again.');}

 const headingFont=await doc.embedFont(StandardFonts.TimesRomanBold);
 let page=doc.addPage([612,792]);let y=744;
 const newPage=()=>{page=doc.addPage([612,792]);y=744;};
 for(let index=0;index<blocks.length;index++){
  const b=blocks[index],centered=b.kind==='name'||b.edit==='Contact';
  const size=b.kind==='name'?(compact?22:25):b.kind==='heading'?12:b.edit==='Contact'?9:(compact?10:10.5);
  const lineHeight=size*(compact?1.15:1.3),gap=b.kind==='heading'?(compact?9:13):b.emphasis?(compact?6:9):(compact?2:4);
  let face=font;if(b.kind==='name'||b.kind==='heading'||b.emphasis){try{headingFont.encodeText(b.text);face=headingFont;}catch{/* Keep full Unicode support through the embedded résumé font. */}}
  const lines=wrap((b.kind==='bullet'?'• ':'')+b.text,face,size,516);
  let keep=gap+lines.length*lineHeight;
  if(b.kind==='heading')keep+=30;
  if(b.emphasis){for(let j=index+1;j<blocks.length&&!blocks[j].emphasis&&blocks[j].kind!=='heading';j++)keep+=wrap((blocks[j].kind==='bullet'?'• ':'')+blocks[j].text,font,10.5,516).length*13.65+4;}
  if(y-Math.min(keep,696)<48)newPage();
  y-=gap;
  if(b.kind==='heading'){page.drawLine({start:{x:48,y},end:{x:564,y},thickness:.5,color:rgb(.6,.6,.6)});y-=7;}
  for(const line of lines){
   if(y-lineHeight<48)newPage();
   const x=centered?Math.max(48,(612-face.widthOfTextAtSize(line,size))/2):48;
   page.drawText(line,{x,y:y-size,size,font:face,color:rgb(.1,.1,.1)});
   y-=lineHeight;
  }
 }
 if(doc.getPageCount()>1&&!compact)return makePdf(blocks,true);
 if(doc.getPageCount()>2)throw new Error('Your résumé is longer than two pages. Shorten descriptions or leave out less relevant items, then try again. Your full draft is still here.');
 doc.setTitle('Résumé');return new Blob([new Uint8Array(await doc.save())],{type:'application/pdf'});
}

function wrap(text:string,font:PDFFont,size:number,width:number){const result:string[]=[];for(const paragraph of text.replace(/\r\n?/g,'\n').replace(/\t/g,'    ').split('\n')){let line='';for(const char of paragraph){if(line&&font.widthOfTextAtSize(line+char,size)>width){const space=line.lastIndexOf(' ');if(space>line.length/2){result.push(line.slice(0,space));line=line.slice(space+1)+char;}else{result.push(line);line=char;}}else line+=char;}result.push(line);}return result;}
