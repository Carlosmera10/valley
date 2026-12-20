// Quién es cada vecino: trabajo, dónde vive, familia y lo que le interesa. Textos propios.
// t: trabajo, v: dónde vive, f: familia, i: lo que le interesa, n: algo útil para la partida
const VEC={
Abigail:{t:'No tiene trabajo fijo. Ayuda a veces en la tienda de su padre.',v:'Tienda de Pierre, en el pueblo.',f:'Hija de Pierre y Caroline.',i:'Los videojuegos, la aventura, las espadas, la flauta y todo lo misterioso. Le encanta explorar.',n:'Algunos días baja a la mina por su cuenta.'},
Alex:{t:'No trabaja. Sueña con ser jugador profesional de gridball, una especie de fútbol americano.',v:'Casa de sus abuelos, junto al río, en el pueblo.',f:'Vive con sus abuelos, George y Evelyn.',i:'El deporte, ponerse en forma y la playa en verano.'},
Caroline:{t:'Lleva la casa y echa una mano en la tienda.',v:'Tienda de Pierre, en el pueblo.',f:'Casada con Pierre, madre de Abigail.',i:'El té y las plantas: cuida un invernadero pequeño en su casa.'},
Clint:{t:'Herrero: mejora tus herramientas, abre geodas y vende menas.',v:'Herrería, en el pueblo.',f:'Vive solo.',i:'Su trabajo en la forja. Le gusta Emily, pero es muy tímido.',n:'Por las noches suele ir a la taberna.'},
Demetrius:{t:'Científico: estudia la naturaleza del valle en su laboratorio.',v:'Carpintería, en la montaña.',f:'Casado con Robin, padre de Maru y padrastro de Sebastian.',i:'La ciencia, los experimentos y la vida salvaje.'},
Dwarf:{t:'Vende bombas, escaleras y objetos de la mina.',v:'En la mina, en una cueva junto a la entrada. Hay que romper la roca con un pico mejorado.',f:'Vive solo.',i:'Las gemas, los minerales y los objetos de su pueblo.',n:'Para entenderle necesitas el traductor enano: dona los 4 pergaminos enanos al museo.'},
Elliott:{t:'Escritor: está escribiendo una novela.',v:'Cabaña de la playa.',f:'Vive solo.',i:'La literatura, el mar y la vida tranquila junto a la costa.'},
Emily:{t:'Camarera de la taberna por las tardes. Además cose su propia ropa.',v:'Casa de la calle de los sauces, en el pueblo.',f:'Vive con su hermana Haley.',i:'Coser y tejer, las gemas, la meditación y todo lo espiritual.',n:'Es muy amiga de Sandy, la del desierto.'},
Evelyn:{t:'Jubilada. Cuida los jardines del pueblo.',v:'Casa de la familia, junto al río, en el pueblo.',f:'Casada con George, abuela de Alex.',i:'Las flores, la jardinería y hornear galletas.'},
George:{t:'Jubilado.',v:'Casa de la familia, junto al río, en el pueblo.',f:'Casado con Evelyn, abuelo de Alex.',i:'Ver la tele. Al principio es gruñón, pero se ablanda con el trato.',n:'Va en silla de ruedas y casi no sale de casa.'},
Gus:{t:'Dueño y cocinero de la taberna.',v:'Taberna, en el pueblo.',f:'Vive solo.',i:'Cocinar y que la gente lo pase bien. Vende comida y recetas.'},
Haley:{t:'No trabaja. Es fotógrafa aficionada.',v:'Casa de la calle de los sauces, en el pueblo.',f:'Vive con su hermana Emily. Sus padres están de viaje por el mundo.',i:'La fotografía, la moda, tomar el sol y la playa.',n:'Al principio es bastante presumida; cambia mucho al conocerla.'},
Harvey:{t:'Médico del pueblo.',v:'Encima de su clínica, en el pueblo.',f:'Vive solo.',i:'Las maquetas de aviones, la radio y cuidar de la salud de todos.'},
Jas:{t:'Es una niña: da clase con Penny.',v:'Rancho de Marnie, en el bosque.',f:'La cuida su tía Marnie. Shane es su padrino.',i:'Saltar a la comba, las muñecas y jugar con Vincent.'},
Jodi:{t:'Lleva la casa.',v:'Casa de la calle de los sauces, en el pueblo.',f:'Madre de Sam y Vincent. Su marido Kent está en el ejército.',i:'Cocinar y su familia. A veces se siente desbordada.'},
Kent:{t:'Soldado retirado.',v:'Casa de la calle de los sauces, en el pueblo.',f:'Casado con Jodi, padre de Sam y Vincent.',i:'Volver a la vida normal con su familia tras la guerra.',n:'No aparece hasta la primavera del año 2.'},
Krobus:{t:'Vende objetos raros, como el huevo sombrío.',v:'Alcantarillas del pueblo. Necesitas la llave oxidada.',f:'Vive solo.',i:'Conocer a los humanos, que suelen temerle.',n:'No puede ser tu pareja, pero sí compañero de casa.'},
Leah:{t:'Artista: escultora y pintora.',v:'Cabaña de Leah, al sur del pueblo, junto al bosque.',f:'Vive sola.',i:'El arte, recolectar en el bosque y la naturaleza.'},
Leo:{t:'Es un niño.',v:'Isla Jengibre. Más adelante puede mudarse al valle.',f:'Lo criaron los loros de la isla.',i:'La naturaleza y los animales de la isla.',n:'Solo aparece cuando llegas a la Isla Jengibre.'},
Lewis:{t:'Alcalde de Pueblo Pelícano. Organiza los festivales.',v:'Casa del alcalde, en el pueblo.',f:'Vive solo.',i:'Que al pueblo le vaya bien. Cuida su huerto.',n:'Te pide favores por carta y en el tablón.'},
Linus:{t:'No tiene trabajo: vive de lo que recolecta.',v:'Una tienda de campaña en la montaña, cerca de la mina.',f:'Vive solo.',i:'La naturaleza y la vida sencilla, sin cosas.'},
Marnie:{t:'Ganadera: vende animales, heno y material para ellos.',v:'Rancho de Marnie, en el bosque.',f:'Tía de Jas y de Shane, que viven con ella.',i:'Sus animales y la vida tranquila del rancho.'},
Maru:{t:'Enfermera en la clínica (martes y jueves) e inventora.',v:'Carpintería, en la montaña.',f:'Hija de Robin y Demetrius, hermanastra de Sebastian.',i:'Construir robots y aparatos, y mirar las estrellas con su telescopio.'},
Pam:{t:'Conductora del autobús al desierto, cuando lo reparas.',v:'Caravana, junto al río, en el pueblo.',f:'Madre de Penny.',i:'Pasar la tarde en la taberna con una cerveza.'},
Penny:{t:'Da clase a Jas y Vincent en el museo.',v:'Caravana, junto al río, en el pueblo.',f:'Hija de Pam.',i:'Leer, cocinar y cuidar de los niños.'},
Pierre:{t:'Dueño de la tienda: semillas, abono y más.',v:'Tienda de Pierre, en el pueblo.',f:'Casado con Caroline, padre de Abigail.',i:'Su negocio y competir con JojaMart.'},
Robin:{t:'Carpintera: construye edificios y amplía tu casa.',v:'Carpintería, en la montaña.',f:'Casada con Demetrius, madre de Sebastian y de Maru.',i:'La madera, construir y estar en forma.'},
Sam:{t:'Trabaja a ratos en JojaMart.',v:'Casa de la calle de los sauces, en el pueblo.',f:'Hijo de Jodi y Kent, hermano de Vincent.',i:'La guitarra y su grupo de música con Sebastian, y el monopatín.'},
Sandy:{t:'Lleva la tienda Oasis: semillas exóticas y ropa.',v:'Oasis, en el desierto. Se llega en autobús.',f:'Vive sola.',i:'Charlar con quien llega al desierto. Es muy amiga de Emily.'},
Sebastian:{t:'Programador: trabaja desde su cuarto.',v:'Sótano de la carpintería, en la montaña.',f:'Hijo de Robin, hermanastro de Maru.',i:'Los videojuegos, los cómics, la ciencia ficción, la lluvia y su moto.',n:'Le gusta estar solo junto al lago de la montaña.'},
Shane:{t:'Trabaja en JojaMart.',v:'Rancho de Marnie, en el bosque.',f:'Sobrino de Marnie y padrino de Jas.',i:'Sus gallinas y la pizza. Al principio está triste y bebe mucho.',n:'Con su amistad puedes conseguir gallinas azules.'},
Vincent:{t:'Es un niño: da clase con Penny.',v:'Casa de la calle de los sauces, en el pueblo.',f:'Hijo de Jodi y Kent, hermano de Sam.',i:'Jugar con Jas y buscar bichos.'},
Willy:{t:'Pescador: vende cañas, cebo y nasas.',v:'Tienda de la playa.',f:'Vive solo.',i:'Pescar, por encima de todo.',n:'Te regala tu primera caña al empezar.'},
Wizard:{t:'Mago: estudia la magia del valle.',v:'Torre del Mago, en el bosque.',f:'Vive solo. Estuvo casado con la bruja.',i:'La magia, los junimos y las esencias.',n:'Gracias a él puedes leer el idioma de los junimos y construir edificios mágicos.'}};
// Página del vecino en la wiki oficial del juego (en inglés, como tu partida), donde están sus retratos
const wiki=id=>'https://stardewvalleywiki.com/'+encodeURIComponent(id);
const quien=id=>{const q=VEC[id];if(!q)return'';const f=(l,t,c='')=>t?`<p${c}><b>${l}:</b> ${t}</p>`:'';
  return`<div class="quien">${f('Trabajo',q.t)}${f('Dónde vive',q.v,' class="lug"')}${f('Familia',q.f)}${f('Le interesa',q.i)}${f('Para tu partida',q.n)}<p><a class="b q wiki" href="${wiki(id)}" target="_blank" rel="noopener noreferrer">Ver su retrato en la wiki</a></p></div>`};
