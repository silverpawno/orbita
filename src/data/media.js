import {readLocal} from './storage';
import defaults from './gallery.json';
export function media(id){
 const data=readLocal('galleries.v1',defaults);
 return data[id]||[];
}
