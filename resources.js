// The offline build supplies the same API with embedded WASM bytes.
export function sqliteOptions(){
  return {locateFile:file=>'vendor/'+file};
}
