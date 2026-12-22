const paths={
 map:'<path d="M3 5 9 3l6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16"/>',
 list:'<path d="M9 6h12M9 12h9M9 18h6M3 6h1m-1 6h1m-1 6h1"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.3"/>',
 search:'<circle cx="10.6" cy="10.6" r="7.1"/><path d="m16 16 5 5"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5m-14 6v3q0 2 2 2h14q2 0 2-2v-3"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',
 ratio:'<circle cx="12" cy="5" r="1.85" fill="currentColor" stroke="none"/><circle cx="12" cy="19" r="1.85" fill="currentColor" stroke="none"/><path d="M4 12h16"/>',
 wallet:'<path d="M4 7h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a3 3 0 0 1-3-3V7q0-2 3-2l12-2v4m4 4h-5a2.5 2.5 0 0 0 0 5h5m-4-2.5h.3"/>',
 house:'<path d="m2.5 10.5 9.5-8 9.5 8M5 9v11h5v-7h4v7h5V9"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',minus:'<path d="M5 12h14"/>',
 focus:'<path d="M3 9V5q0-2 2-2h4m6 0h4q2 0 2 2v4m0 6v4q0 2-2 2h-4m-6 0H5q-2 0-2-2v-4"/>',
 left:'<path d="m14.5 6-6 6 6 6"/>',right:'<path d="m9.5 6 6 6-6 6"/>',
 compare:'<path d="M12 3v18M3 7h6v12H4q-1 0-1-1Zm12-2h5q1 0 1 1v13h-6Z"/>',
 up:'<path d="m6 15 6-6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',sort:'<path d="m8 8 4-4 4 4m-8 8 4 4 4-4"/>',
 pin:'<path d="M19.5 10c0 5.3-7.5 11.5-7.5 11.5S4.5 15.3 4.5 10a7.5 7.5 0 1 1 15 0Z"/><circle cx="12" cy="10" r="2.4"/>'
}
export const icon = name=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
