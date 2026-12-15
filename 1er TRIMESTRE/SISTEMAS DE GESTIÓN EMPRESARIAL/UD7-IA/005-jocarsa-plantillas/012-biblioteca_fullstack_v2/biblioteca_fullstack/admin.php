<?php
session_start();
$secret=getenv('BIBLIOTECA_ADMIN_PASSWORD');
if (!$secret) { http_response_code(503); exit('Configura BIBLIOTECA_ADMIN_PASSWORD en Apache.'); }
function h($s){return htmlspecialchars((string)$s,ENT_QUOTES,'UTF-8');}
if(empty($_SESSION['admin'])){
 if($_SERVER['REQUEST_METHOD']==='POST' && hash_equals($secret,(string)($_POST['password']??''))){session_regenerate_id(true);$_SESSION['admin']=true;header('Location: admin.php');exit;}
 echo '<meta charset="utf-8"><form method="post"><label>Contraseña <input type="password" name="password" required></label><button>Entrar</button></form>';exit;
}
$_SESSION['csrf']??=bin2hex(random_bytes(32));
$db=new PDO('sqlite:'.__DIR__.'/datos/biblioteca.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$db->exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000');
function ejecutar($sql,$args=[]){global $db;$s=$db->prepare($sql);$s->execute($args);return $s;}
function catalogo(){return array_map(function($p){$p['id']=(int)$p['id'];$p['tecnologias']=ejecutar('SELECT e.nombre FROM etiquetas e JOIN plantilla_etiqueta pe ON pe.etiqueta_id=e.id WHERE pe.plantilla_id=? ORDER BY pe.rowid',[$p['id']])->fetchAll(PDO::FETCH_COLUMN);return $p;},ejecutar('SELECT id,titulo,codigo FROM plantillas ORDER BY id')->fetchAll(PDO::FETCH_ASSOC));}
$error='';
if($_SERVER['REQUEST_METHOD']==='POST'){
 if(!hash_equals($_SESSION['csrf'],(string)($_POST['csrf']??''))){http_response_code(403);exit('CSRF inválido');}
 $op=$_POST['op']??''; if($op==='logout'){session_destroy();header('Location: admin.php');exit;}
 $lock=fopen(__DIR__.'/datos/export.lock','c');if(!$lock||!flock($lock,LOCK_EX))exit('No se pudo bloquear la escritura');
 $tmp=null;
 try{
 $db->beginTransaction();$id=(int)($_POST['id']??0);
 switch($op){
 case 'etiqueta':$nombre=trim($_POST['nombre']??'');if($nombre==='')throw new Exception('Nombre obligatorio');if($id)ejecutar('UPDATE etiquetas SET nombre=? WHERE id=?',[$nombre,$id]);else ejecutar('INSERT INTO etiquetas(nombre) VALUES(?)',[$nombre]);break;
 case 'borrar_etiqueta':ejecutar('DELETE FROM etiquetas WHERE id=?',[$id]);break;
 case 'plantilla':$titulo=trim($_POST['titulo']??'');$codigo=$_POST['codigo']??'';if($titulo===''||trim($codigo)==='')throw new Exception('Título y código obligatorios');if($id)ejecutar('UPDATE plantillas SET titulo=?,codigo=? WHERE id=?',[$titulo,$codigo,$id]);else{ejecutar('INSERT INTO plantillas(titulo,codigo) VALUES(?,?)',[$titulo,$codigo]);$id=(int)$db->lastInsertId();}ejecutar('DELETE FROM plantilla_etiqueta WHERE plantilla_id=?',[$id]);foreach(array_unique(array_map('intval',$_POST['tags']??[])) as $tag)ejecutar('INSERT INTO plantilla_etiqueta VALUES(?,?)',[$id,$tag]);break;
 case 'borrar_plantilla':ejecutar('DELETE FROM plantillas WHERE id=?',[$id]);break;
 case 'exportar':break;
 default:throw new Exception('Operación desconocida');
 }
 $json=json_encode(catalogo(),JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE|JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);
 $tmp=tempnam(__DIR__,'catalogo-');if(!$tmp||file_put_contents($tmp,$json)!==strlen($json))throw new Exception('Error escribiendo JSON');chmod($tmp,0644);
 $db->commit();if(!rename($tmp,__DIR__.'/plantillas.json'))throw new Exception('SQLite actualizado, pero falló la publicación. Pulsa Regenerar JSON.');
 header('Location: admin.php?ok=1');exit;
 }catch(Throwable $e){if($db->inTransaction())$db->rollBack();$error=$e->getMessage();}finally{if($tmp&&file_exists($tmp))unlink($tmp);flock($lock,LOCK_UN);fclose($lock);}
}
$tags=ejecutar('SELECT * FROM etiquetas ORDER BY nombre')->fetchAll(PDO::FETCH_ASSOC);$plantillas=catalogo();$edit=null;foreach($plantillas as $p)if($p['id']==(int)($_GET['editar']??0))$edit=$p;
function csrf(){echo '<input type="hidden" name="csrf" value="'.h($_SESSION['csrf']).'">';}
?><!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Administración</title><style>*{box-sizing:border-box}body{font:15px system-ui;background:#e8eef2;color:#30465a;margin:24px}main{display:grid;grid-template-columns: minmax(240px,1fr) minmax(0,3fr);gap:16px}section{background:#ffffffb8;border:1px solid #8096a7;padding:18px}form{margin:8px 0}input,textarea,button{font:inherit;padding:8px;border:1px solid #8096a7;background:#f7fafb;color:inherit}textarea,input[name=titulo]{width:100%}textarea{font-family:monospace;min-height:240px}button{cursor:pointer}label{display:inline-block;margin:4px}table{width:100%;border-collapse:collapse}td{padding:8px;border-bottom:1px solid #bbc9d3;overflow-wrap:anywhere}a{color:inherit}@media(max-width:750px){main{grid-template-columns:1fr}}</style><h1>jocarsa | código · administración</h1><a href="index.html">Ver biblioteca</a><?php if($error)echo '<p role="alert">'.h($error).'</p>';elseif(isset($_GET['ok']))echo '<p>Guardado y JSON publicado.</p>';?><form method="post"><?php csrf();?><button name="op" value="exportar">Regenerar JSON</button> <button name="op" value="logout">Cerrar sesión</button></form><main><section><h2>Etiquetas</h2><form method="post"><?php csrf();?><input name="nombre" required placeholder="Nueva etiqueta"><button name="op" value="etiqueta">Añadir</button></form><?php foreach($tags as $t):?><form method="post"><?php csrf();?><input type="hidden" name="id" value="<?=$t['id']?>"><input name="nombre" required value="<?=h($t['nombre'])?>"><button name="op" value="etiqueta">Guardar</button><button name="op" value="borrar_etiqueta" onclick="return confirm('¿Eliminar etiqueta de todas las plantillas?')">Eliminar</button></form><?php endforeach;?></section><section><h2><?=$edit?'Editar':'Nueva'?> plantilla</h2><form method="post"><?php csrf();?><input type="hidden" name="id" value="<?=$edit['id']??0?>"><input name="titulo" required placeholder="Título" value="<?=h($edit['titulo']??'')?>"><p><?php foreach($tags as $t):?><label><input type="checkbox" name="tags[]" value="<?=$t['id']?>" <?=in_array($t['nombre'],$edit['tecnologias']??[],true)?'checked':''?>><?=h($t['nombre'])?></label><?php endforeach;?></p><textarea name="codigo" required placeholder="Código fuente"><?=h($edit['codigo']??'')?></textarea><button name="op" value="plantilla">Guardar plantilla</button> <a href="admin.php">Nueva</a></form><h2>Plantillas (<?=count($plantillas)?>)</h2><table><?php foreach($plantillas as $p):?><tr><td><?=h($p['titulo'])?></td><td><?=h(implode(', ',$p['tecnologias']))?></td><td><a href="?editar=<?=$p['id']?>">Editar</a><form method="post" onsubmit="return confirm('¿Eliminar plantilla?')"><?php csrf();?><input type="hidden" name="id" value="<?=$p['id']?>"><button name="op" value="borrar_plantilla">Eliminar</button></form></td></tr><?php endforeach;?></table></section></main></html>
