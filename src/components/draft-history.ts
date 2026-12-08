  'use client';
  import { useEffect, useRef, useState } from 'react';
  import { Stack } from '@/lib/structures';

  type Snapshot = Record<string,string>;
  export function useDraftHistory(enabled: boolean) {
    const formRef = useRef<HTMLFormElement>(null);
    const undo = useRef(new Stack<Snapshot>()); const redo = useRef(new Stack<Snapshot>());
    const current = useRef<Snapshot>({}); const [,render] = useState(0);
    function capture() {
      const result: Snapshot = {};
      if (formRef.current) for (const element of Array.from(formRef.current.elements)) {
        if ((element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement) && element.name && !['password','file','hidden'].includes(element.type)) result[element.name]=element.value;
      }
      return result;
    }
    useEffect(()=>{current.current=capture();undo.current.clear();redo.current.clear();},[enabled]);
    function changed() {
      if(!enabled)return;
      const next=capture();if(JSON.stringify(next)===JSON.stringify(current.current))return;
      undo.current.push(current.current);redo.current.clear();current.current=next;render(n=>n+1);
    }
    function restore(snapshot: Snapshot) {
      for(const [name,value] of Object.entries(snapshot)){
        const element=formRef.current?.elements.namedItem(name);
        if(element instanceof HTMLInputElement || element instanceof HTMLSelectElement || element instanceof HTMLTextAreaElement)element.value=value;
      }
      current.current=snapshot;render(n=>n+1);
    }
    function step(back:boolean) {
      const source=back?undo.current:redo.current;const target=back?redo.current:undo.current;
      const previous=source.pop();if(!previous)return;
      target.push(current.current);restore(previous);
    }
    function clear(){undo.current.clear();redo.current.clear();current.current=capture();render(n=>n+1);}
    return {formRef,changed,clear,undo:()=>step(true),redo:()=>step(false),undoCount:undo.current.size,redoCount:redo.current.size};
  }
