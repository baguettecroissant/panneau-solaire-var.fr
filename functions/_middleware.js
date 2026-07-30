const PRIMARY_HOST='panneau-solaire-du-var.fr';

export async function onRequest({request,next}){
  const url=new URL(request.url);
  if(url.hostname===`www.${PRIMARY_HOST}`){
    url.hostname=PRIMARY_HOST;
    url.protocol='https:';
    url.port='';
    return Response.redirect(url.toString(),301);
  }
  return next();
}
