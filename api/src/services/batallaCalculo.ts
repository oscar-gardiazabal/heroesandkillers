import { Batalla } from "@/models/batalla";
import { guardarEquipo } from "@/services/criaturas";

const campoBatallaX = 1400;
const campoBatallaY = 500;

const VPArquero = 30;
const VPMAGO = 15;

type CalcularBatallaType = { resultado: string, muertes: string, batalla: any[] };
export async function calcularBatalla1(batalla: Batalla): Promise<CalcularBatallaType> {
  const muertesList: string[] = [];
  let anterior;

  let equipo1 = batalla.alinLoc && JSON.parse(batalla.alinLoc);
  if (!equipo1 || !equipo1.length) {
    equipo1 = (await guardarEquipo(batalla.eqLocId, batalla.tipo, false)).slice(0, 5);
    if (!equipo1 || !equipo1.length) throw new Error("!equipo1 " + batalla.eqLocId);
  }

  let equipo2 = batalla.alinVis && JSON.parse(batalla.alinVis);
  if (!equipo2 || !equipo2.length) {
    equipo2 = (await guardarEquipo(batalla.eqVisId, batalla.tipo, false)).slice(0, 5);
    if (!equipo2 || !equipo2.length) throw new Error("!equipo2 " + batalla.eqVisId);
  }

  const equipo1Clone = JSON.parse(JSON.stringify(equipo1));
  const equipo2Clone = JSON.parse(JSON.stringify(equipo2));

  const criaturas = { ...criaturasBatalla(equipo1Clone), ...criaturasBatalla(equipo2Clone) };

  const random = Math.random();

  const spriteEquipo1 = equipar(equipo1Clone, 1);
  const spriteEquipo2 = equipar(equipo2Clone, 2);

  let equiposCalculo = ordenarIniciativa(criaturas, spriteEquipo1, spriteEquipo2);

  const cargarBatalla: any[] = [];
  let muertos1 = 0;
  let muertos2 = 0;

  let frame = 0;

  while (muertos1 < equipo1Clone.length && muertos2 < equipo2Clone.length) {
    muertos1 = 0;
    muertos2 = 0;

    for (let i = 0; i < equiposCalculo.length; i++) {
      if (1 === equiposCalculo[i].equipo) {
        equiposCalculo = IA(criaturas, equiposCalculo, 1, i, random, muertesList);
        if (equiposCalculo[i].estado === "muerto") {
          muertos1++;
        }
      }
      if (2 === equiposCalculo[i].equipo) {
        equiposCalculo = IA(criaturas, equiposCalculo, 2, i, random, muertesList);
        if (equiposCalculo[i].estado === "muerto") {
          muertos2++;
        }
      }
    }

    cargarBatalla[frame] = copiarFrame(anterior, equiposCalculo);
    anterior = JSON.parse(JSON.stringify(equiposCalculo));

    frame++;
    if (frame > 1000) break;
  }

  if (muertos1 === muertos2 && muertos1 < equipo1Clone.length && muertos2 < equipo2Clone.length) {
    let hp1 = 0;
    let hp2 = 0;
    for (const u of equiposCalculo) {
      if (u.estado === "muerto") continue;
      if (u.equipo === 1) hp1 += Math.max(0, Number(u.vida) || 0);
      if (u.equipo === 2) hp2 += Math.max(0, Number(u.vida) || 0);
    }
    if (hp1 >= hp2) {
      muertos2 = Math.min(equipo2Clone.length, muertos2 + 1);
    } else {
      muertos1 = Math.min(equipo1Clone.length, muertos1 + 1);
    }
  }

  return {
    resultado: muertos2 + "-" + muertos1,
    muertes: muertesList.length ? muertesList.join(",") + "," : "",
    batalla: cargarBatalla
  };
}

function copiarFrame(anterior, equipos) {
  const clone = JSON.parse(JSON.stringify(equipos));

  for (let i = 0; i < clone.length; i++) {
    if (anterior) eliminarStats(clone[i], anterior[i]);
    reiniciarStats(equipos[i]);
  }

  return clone;
}

// function copiarFrameAcademia(criaturas: { [id: string]: any }, anterior: any, equipos: any[]): any {
//   const retorno: any = {};

//   if (!equipos.length) throw "!equipos.length";

//   for (let i = 0; i < equipos.length; i++) {
//     retorno[i] = JSON.parse(JSON.stringify(equipos[i]));
//     retorno[i].vida = Math.round(retorno[i].vida / criaturas[retorno[i].id].vida * 25);
//     retorno[i] = eliminarStats(retorno[i], anterior, i);
//     reiniciarStats(equipos[i]);
//   }

//   if (!Object.keys(retorno).length) throw "!Object.keys(retorno).length";

//   return retorno;
// }

// export function calcularBatalla(equipo1, equipo2) {
//   batalla.criaturas = {};
//   batalla.ids = [];
//   var anterior;

//   setCriaturasBatalla(equipo1);
//   setCriaturasBatalla(equipo2);
//   batalla.random = equipo1[0].id + equipo2[0].id;

//   equipo1 = equipar(equipo1, 1);
//   equipo2 = equipar(equipo2, 2);

//   var equiposBatalla = ordenarIniciativa(equipo1, equipo2);

//   var cargarBatalla: any[] = [];
//   var muertos1 = 0;
//   var muertos2 = 0;

//   cargarBatalla[0] = JSON.parse(JSON.stringify(equiposBatalla));
//   var frame = 1;

//   //run calculation    
//   while (muertos1 < 5 && muertos2 < 5) {

//     muertos1 = 0;
//     muertos2 = 0;

//     for (var i = 0; i < equiposBatalla.length; i++) {

//       if (equiposBatalla[i].equipo == 1) {
//         equiposBatalla = IA(equiposBatalla, 1, i);
//         if (equiposBatalla[i].vida <= 0) {
//           muertos1++;
//         }
//       }
//       if (equiposBatalla[i].equipo == 2) {
//         equiposBatalla = IA(equiposBatalla, 2, i);
//         if (equiposBatalla[i].vida <= 0) {
//           muertos2++;
//         }
//       }
//     }

//     cargarBatalla[frame] = copiarFrame(anterior, equiposBatalla);
//     anterior = JSON.parse(JSON.stringify(equiposBatalla));

//     frame++;

//     //maximum length battle
//     if (frame > 1000) {
//       break;
//     }
//   }

//   return cargarBatalla;
// }

// function copiarFrame(anterior, equipos) {
//   var retorno: any[] = [];

//   for (var i = 0; i < equipos.length; i++) {
//     retorno[i] = JSON.parse(JSON.stringify(equipos[i]));
//     retorno[i] = eliminarStats(retorno[i], anterior, i);
//     reiniciarStats(equipos[i]);
//   }
//   return retorno;
// }

function reiniciarStats(criat) {
  delete criat.golpe;
  delete criat.magia;
  delete criat.cura;
  delete criat.alert;
  delete criat.alert2;
  delete criat.alert3;
}

function eliminarStats(criat, anterior) {
  // criat.x = criat.x && criat.x.toFixed(1);
  // criat.y = criat.y && criat.y.toFixed(1);
  // delete criat.equipo;
  // delete criat.arm;
  // delete criat.def;
  // delete criat.vel;

  // if (typeof anterior !== 'undefined') {
  //   if (criat.vida == anterior.vida) {
  //     delete criat.vida;
  //   }
  //   if (criat.x == anterior.x) {
  //     delete criat.x;
  //   }
  //   if (criat.y == anterior.y) {
  //     delete criat.y;
  //   }
  //   if (criat.estado == anterior.estado) {
  //     delete criat.estado;
  //   }
  //   if (criat.sprite == anterior.sprite) {
  //     delete criat.sprite;
  //   }
  //   if (criat.z == anterior.z) {
  //     delete criat.z;
  //   }
  // }

  for (const attr in criat) {
    // if ("id" == attr) continue;
    // if (criat[attr] != anterior[attr]) continue;
    if (Number(criat[attr])) criat[attr] = Math.round(criat[attr]);

    delete criat.arm;
    delete criat.def;
    delete criat.vel;
    delete criat.objetivo;

    // delete criat[attr];
    if (criat.sprite == anterior.sprite) delete criat.sprite;
    if (criat.estado == anterior.estado) delete criat.estado;
  }

  return criat;
}

export function IA(
  criaturas,
  conjunto,
  equipo: number,
  posicion: number,
  random: number,
  muertesList: string[] = []
) {
  let statsAliado;
  let statsEnemigo;
  let stats;
  let statsObjetivo;

  let bloqueadoAliado = false;
  let bloqueadoAliadoX = false;
  let bloqueadoAliadoY = false;

  let bloqueadoEnemigo = false;
  let bloqueadoEnemigoX = false;
  let bloqueadoEnemigoY = false;

  let bloqueadoObjetivo = false;
  let bloqueadoObjetivoX = false;
  let bloqueadoObjetivoY = false;

  stats = conjunto[posicion];
  stats.x = stats.x || Math.random() * 500; //DEBUG
  stats.y = stats.y || Math.random() * 500; //DEBUG

  let z = 0;
  for (const criatura of conjunto) {
    if (stats.y > criatura.y) {
      z++;
    }
  }
  stats.z = z;

  if (equipo == 1) {
    statsAliado = obtenerEquipo(1);
    statsAliado = cortarEquipo(statsAliado, stats.id);
    statsEnemigo = obtenerEquipo(2);
  }
  if (equipo == 2) {
    statsAliado = obtenerEquipo(2);
    statsAliado = cortarEquipo(statsAliado, stats.id);
    statsEnemigo = obtenerEquipo(1);
  }

  const criatura = criaturas[stats.id];
  let criatObj;

  const alto = criatura.alto;
  const ancho = criatura.ancho;

  stats.vel = criaturas[stats.id].vel;
  stats.arm = criaturas[stats.id].arm;
  stats.def = criaturas[stats.id].def;

  if (stats.efecto != null && stats.estado !== 'muerto') {
    for (let i = stats.efecto.length - 1; i >= 0; i--) {
      stats.efecto[i].rgEfecto--;
      const rgEfectoTick = stats.efecto[i].rgEfecto;
      const efectoTick = stats.efecto[i].efecto;

      if (efectoTick == "fuego") {
        if (rgEfectoTick % 12 == 0) {
          const fDmg = stats.efecto[i].dano || Math.max(2, Math.round(criatura.poder * 0.25));
          const caster = stats.efecto[i].casterId ? criaturas[stats.efecto[i].casterId] : criatura;
          magia(caster || criatura, stats, fDmg);
        }
      } else if (efectoTick == "hielo") {
        stats.vel = stats.vel * 0.5;
      } else if (efectoTick == "rayo") {
        stats.vel = 0;
        criatura.rgMovimiento = 0;
        criatura.rgAtaque = -1;
        if (rgEfectoTick == 0) {
          criatura.rgAtaque = 999;
        }
      } else if (efectoTick == "piedra") {
        stats.arm = Math.max(0.15, stats.arm * 0.7);
        stats.def = Math.max(0.15, stats.def * 0.8);
      } else if (efectoTick == "veneno") {
        if (rgEfectoTick % 20 == 0 && stats.vida > 0) {
          const caster = stats.efecto[i].casterId ? criaturas[stats.efecto[i].casterId] : criatura;
          golpe(caster || criatura, stats, Math.max(1, Math.round(stats.vida * 0.05)));
        }
      }

      if (rgEfectoTick <= 0) {
        stats.efecto.splice(i, 1);
      }
    }
  }

  if (criatura.rgProyectil == 0 && stats.estado !== 'muerto') {
    if (criatura.clase == 'mago') {
      const imp = stats.objetivoProyectil;
      const danoExtra = 0;
      if (imp) {
        for (const enemigo of statsEnemigo) {
          if ((enemigo.x < imp.x + 50 && enemigo.x > imp.x - 50) && (enemigo.y < imp.y + 50 && enemigo.y > imp.y - 50)) {
            criatObj = criaturas[enemigo.id];
            const defMult = typeof enemigo.def === "number" ? enemigo.def : criatObj.def;
            magia(criatura, enemigo, Math.round((criatura.poder * 0.7 + danoExtra) * defMult));
          }
        }
      }
    } else if (criatura.clase == 'arquero') {
      const objetivo = conjunto.find((c) => c.id == stats.objetivoProyectil);
      if (objetivo && objetivo.estado !== 'muerto') {
        criatObj = criaturas[objetivo.id];
        const armMult = typeof objetivo.arm === "number" ? objetivo.arm : criatObj.arm;
        golpe(criatura, objetivo, Math.round(criatura.dano * 0.8 * armMult));
      }
    } else if (criatura.clase == 'healer') {
      const objetivo = conjunto.find((c) => c.id == stats.objetivoProyectil);
      if (objetivo && objetivo.estado !== 'muerto') {
        criatObj = criaturas[objetivo.id];
        const defMult = typeof objetivo.def === "number" ? objetivo.def : criatObj.def;
        magia(criatura, objetivo, Math.round(criatura.poder * 0.8 * defMult));
      }
    }
  }

  if (stats.vida <= 0) {
    if (stats.estado != 'muerto') {
      let muerto = true;
      if (criatura.raza == "muerto") {
        muerto = false;
        if (typeof criatura.muerto == 'undefined') {
          criatura.muerto = 80;
          criatura.rgEspecial = 999;
          criatura.vel = criatura.vel * 1.5;
          criatura.ataq = Math.max(12, Math.round(criatura.ataq * 0.67));
          criatura.actitud = "agresivo";
        } else {
          if (criatura.muerto <= 0) {
            muerto = true;
          } else {
            criatura.muerto--;
          }
        }
      }
      if (muerto) {
        stats.estado = 'muerto';
        if (typeof stats.objetivo == "undefined" && statsEnemigo.length > 0) {
          stats.objetivo = statsEnemigo[0].id;
        }
        statsObjetivo = conjunto.find((c) => c.id == stats.objetivo);
        stats.sprite = direccionAccion("muer");
      }
    }
  }

  if (stats.estado != 'muerto') {

    if (criatura.rgParado < 3) {
      avanzarTurno();
      criatura.rgParado++;
      return conjunto;
    }

    const existeEnemigo = statsEnemigo.length > 0;

    if (existeEnemigo) {
      const conjuntoObjectivo = conjunto.find((c) => c.id == stats.objetivo);

      if (criatura.rgAtaque == 6) {
        statsObjetivo = conjuntoObjectivo || getObjetivo();

        if (statsObjetivo) {
          let distancia;
          stats.estado = 'golpe';
          if (criatura.clase == 'barbaro' || criatura.clase == 'paladin' || criatura.clase == 'shinobi') {
            criatObj = criaturas[statsObjetivo.id];
            const armMult = typeof statsObjetivo.arm === "number" ? statsObjetivo.arm : criatObj.arm;
            const dmgMelee = Math.round(criatura.dano * armMult);
            golpe(criatura, statsObjetivo, dmgMelee);
            if (criatObj && criatObj.mutacion == 'puas' && statsObjetivo.vida > 0) {
              golpe(criatObj, stats, Math.max(1, Math.round(dmgMelee * 0.2)));
            }
          } else if (criatura.clase == 'arquero' || criatura.clase == 'healer') {
            stats.objetivoProyectil = statsObjetivo.id;
            distancia = distanciaRel(stats, statsObjetivo);
            criatura.rgProyectil = Math.max(1, Math.floor(distancia / criatura.velocidadProyectil));
          } else if (criatura.clase == 'mago') {
            stats.objetivoProyectil = {
              x: statsObjetivo.x,
              y: statsObjetivo.y
            };
            distancia = distanciaRel(stats, statsObjetivo);
            criatura.rgProyectil = Math.max(1, Math.floor(distancia / criatura.velocidadProyectil));
          }
        }

      } else if (criatura.rgAtaque == 7) {
        stats.estado = 'atacar';

      } else if (criatura.especial < 16) {

        if (criatura.clase == 'barbaro') {
          stats.x = criatura.arrayDespl[criatura.especial].x;
          stats.y = criatura.arrayDespl[criatura.especial].y;

          if (criatura.especial == 15) {
            stats.estado = "finEspecial";
            moverVacio();
            statsObjetivo = conjuntoObjectivo;
            if (statsObjetivo && getDistancia(statsObjetivo, stats) < 50) {
              const c = criaturas[statsObjetivo.id];
              const defMult = typeof statsObjetivo.def === "number" ? statsObjetivo.def : c.def;
              magia(criatura, statsObjetivo, Math.round(criatura.poder * defMult));

              if (statsObjetivo.vida > 0 && typeof criatura.elemento != 'undefined') {
                efectoElemento(statsObjetivo, criatura.elemento, 0.7);
              }
            }
          }

        } else if (criatura.clase == 'arquero') {
          stats.x = criatura.arrayDespl[criatura.especial].x;
          stats.y = criatura.arrayDespl[criatura.especial].y;
          statsObjetivo = conjuntoObjectivo;
          if (criatura.especial == 15) {
            stats.estado = "finEspecial";
            moverVacio();
            if (statsObjetivo && statsObjetivo.vida > 0 && typeof criatura.elemento != 'undefined') {
              efectoElemento(statsObjetivo, criatura.elemento, 1);
            }
          }

        } else if (criatura.clase == 'mago') {
          if (criatura.especial == 15) {
            stats.estado = "finEspecial";
            for (const enemigo of statsEnemigo) {
              if ((enemigo.x < stats.x + 100 && enemigo.x > stats.x - 100) && (enemigo.y < stats.y + 100 && enemigo.y > stats.y - 100)) {
                const c = criaturas[enemigo.id];
                const defMult = typeof enemigo.def === "number" ? enemigo.def : c.def;
                magia(criatura, enemigo, Math.round(criatura.poder * 0.7 * defMult));

                if (enemigo.vida > 0 && typeof criatura.elemento != 'undefined') {
                  efectoElemento(enemigo, criatura.elemento, 0.7);
                }
              }
            }
          }

        } else if (criatura.clase == 'shinobi') {
          if (criatura.arrayDespl && criatura.arrayDespl[criatura.especial]) {
            stats.x = criatura.arrayDespl[criatura.especial].x;
            stats.y = criatura.arrayDespl[criatura.especial].y;
          }
          if (criatura.especial == 15) {
            stats.estado = "finEspecial";
            moverVacio();

            for (const enemigo of statsEnemigo) {
              if ((enemigo.x < stats.x + 95 && enemigo.x > stats.x - 95) && (enemigo.y < stats.y + 95 && enemigo.y > stats.y - 95)) {
                const c = criaturas[enemigo.id];
                const armMult = typeof enemigo.arm === "number" ? enemigo.arm : c.arm;
                golpe(criatura, enemigo, Math.round((criatura.dano * 1.05 + criatura.poder * 0.35) * armMult));

                if (enemigo.vida > 0 && typeof criatura.elemento != 'undefined') {
                  efectoElemento(enemigo, criatura.elemento, 0.7);
                }
              }
            }
          }

        } else if (criatura.clase == 'paladin') {
          if (criatura.especial == 15) {
            stats.estado = "finEspecial";

            for (const enemigo of statsEnemigo) {
              if ((enemigo.x < stats.x + 110 && enemigo.x > stats.x - 110) && (enemigo.y < stats.y + 110 && enemigo.y > stats.y - 110)) {
                const c = criaturas[enemigo.id];
                const armMult = typeof enemigo.arm === "number" ? enemigo.arm : c.arm;
                golpe(criatura, enemigo, Math.round((criatura.dano * 0.85 + criatura.poder * 0.45) * armMult));

                if (enemigo.vida > 0) {
                  const pushDx = enemigo.x - stats.x;
                  const pushDy = enemigo.y - stats.y;
                  const pushDist = Math.max(1, Math.sqrt(pushDx * pushDx + pushDy * pushDy));
                  enemigo.x = Math.max(40, Math.min(campoBatallaX - 40, Math.round(enemigo.x + (pushDx / pushDist) * 75)));
                  enemigo.y = Math.max(60, Math.min(campoBatallaY - 30, Math.round(enemigo.y + (pushDy / pushDist) * 75)));
                  if (typeof criatura.elemento != 'undefined') {
                    efectoElemento(enemigo, criatura.elemento, 0.7);
                  }
                }
              }
            }
          }

        } else if (criatura.clase == 'healer') {
          if (criatura.especial == 15) {
            stats.estado = "finEspecial";

            for (const aliado of [stats, ...statsAliado]) {
              if ((aliado.x < stats.x + 500 && aliado.x > stats.x - 500) && (aliado.y < stats.y + 500 && aliado.y > stats.y - 500)) {
                if (aliado && aliado.vida > 0 && aliado.estado !== 'muerto') {
                  cura(aliado, Math.round(criatura.poder * 0.8));
                  if (criatura.elemento === "piedra" || criatura.elemento === "naturaleza") {
                    efectoElemento(aliado, criatura.elemento, 0.7);
                  }
                }
              }
            }
          }
        }

        criatura.especial++;

      } else if (criatura.rgMovimiento >= criatura.reac && criatura.rgAtaque > 12) {

        statsObjetivo = getObjetivo();
        // console.log("statsObjetivo", statsObjetivo);
        let noEspecial = true;

        if (criatura.rgEspecial > criatura.reacEspecial) {

          const dist = getDistancia(statsObjetivo, stats)
          if (criatura.clase == 'barbaro' && dist < 200 && dist > 80) {
            stats.estado = "iniEspecial";
            reaccion('salto');
            noEspecial = false;

          } else if (criatura.clase == 'arquero' && dist < 50) {
            stats.estado = "iniEspecial";
            reaccion('flecha');
            noEspecial = false;

          } else if (criatura.clase == 'mago' && dist < 50) {
            stats.estado = "iniEspecial";
            reaccion('nova');
            noEspecial = false;

          } else if (criatura.clase == 'paladin' && dist < 50) {
            stats.estado = "iniEspecial";
            reaccion('empuje');
            noEspecial = false;

          } else if (criatura.clase == 'shinobi' && dist < 50) {
            stats.estado = "iniEspecial";
            reaccion('rueda');
            noEspecial = false;

          } else if (criatura.clase == 'healer') {
            stats.estado = "iniEspecial";
            reaccion('curar');
            noEspecial = false;
          }
        }

        if (noEspecial) {

          if (criatura.rgAtaque > criatura.ataq && getDistancia(statsObjetivo, stats) <= criatura.alcance) {
            reaccion('atacar');
          } else {

            if (criatura.actitud == 'cauto') {
              criatObj = criaturas[statsObjetivo.id];
              if (getDistancia(statsObjetivo, stats) < criatObj.alcance) {
                huir();
              } else {
                perseguir();
              }
            } else if (criatura.actitud == 'agresivo') {
              perseguir();
            } else if (criatura.actitud == 'moderado') {
              if (criatura.alcance < getDistancia(statsObjetivo, stats)) {
                perseguir();
              } else {
                reaccion('parado');
              }
            }
          }
        }

      } else if (criatura.rgAtaque > criatura.ataq && conjuntoObjectivo && conjuntoObjectivo.estado !== 'muerto' && getDistancia(conjuntoObjectivo, stats) <= criatura.alcance) {
        statsObjetivo = conjuntoObjectivo;
        reaccion('atacar');

      } else if (stats.estado == 'perseguir' && conjuntoObjectivo && conjuntoObjectivo.estado !== 'muerto') {
        statsObjetivo = conjuntoObjectivo;
        perseguir();
      } else if (stats.estado == 'huir' && conjuntoObjectivo && conjuntoObjectivo.estado !== 'muerto') {
        statsObjetivo = conjuntoObjectivo;

        huir();
      } else if (criatura.rgAtaque > 12) {
        statsObjetivo = getObjetivo();
        reaccion('parado');
      }
    }

    stats.x = Math.max(40, Math.min(campoBatallaX - 40, stats.x));
    stats.y = Math.max(60, Math.min(campoBatallaY - 30, stats.y));

    criatura.xAnterior = stats.x;
    criatura.yAnterior = stats.y;
  }

  avanzarTurno();
  return conjunto;

  //FUNCIONES BATALLA IA

  function avanzarTurno() {
    criatura.rgProyectil--;
    criatura.rgAtaque++;
    criatura.rgEspecial++;
    criatura.rgMovimiento++;
  }

  function reaccion(estado) {

    if (estado == 'perseguir') {
      if (stats.estado != 'perseguir') {
        stats.estado = 'perseguir';
        stats.objetivo = statsObjetivo.id;

        criatura.rgMovimiento = 0;
      }

    } else if (estado == 'huir') {
      stats.sprite = direccionSprite(estado);
      if (stats.estado != 'huir') {
        stats.estado = 'huir';
        stats.objetivo = statsObjetivo.id;
        criatura.rgMovimiento = 0;
      }

    } else if (estado == 'parado') {
      stats.estado = 'parado';
      stats.sprite = direccionAccion("para");

    } else if (estado == 'atacar') {
      stats.estado = 'atacar';
      stats.objetivo = statsObjetivo.id;
      criatura.rgAtaque = 0;
      stats.sprite = direccionAccion("golp");

    } else if (estado == 'salto') {
      stats.estado = 'iniEspecial';
      stats.objetivo = statsObjetivo.id;
      criatura.rgEspecial = 0;
      stats.sprite = direccionAccion("espe");

      criatura.arrayDespl = [];
      criatura.especial = 0;
      const varX = statsObjetivo.x - stats.x;
      const varY = statsObjetivo.y - stats.y;

      for (let i = 0; i < 16; i++) {
        const frame: any = {};
        frame.x = Math.max(40, Math.min(campoBatallaX - 40, stats.x + Math.round(varX / 16 * i)));
        frame.y = Math.max(60, Math.min(campoBatallaY - 30, stats.y + Math.round(varY / 16 * i - Math.abs(Math.abs(i - 8) - 8) * 10)));
        criatura.arrayDespl[i] = frame;
      }

    } else if (estado == 'flecha') {
      stats.estado = 'iniEspecial';
      stats.objetivo = statsObjetivo.id;
      criatura.rgEspecial = 0;
      stats.sprite = direccionAccion("espe");

      criatura.arrayDespl = [];
      criatura.especial = 0;
      const dist = Math.max(1, distanciaRel(statsObjetivo, stats));
      const varX = (statsObjetivo.x - stats.x) * 150 / dist;
      const varY = (statsObjetivo.y - stats.y) * 150 / dist;

      for (let i = 0; i < 6; i++) {
        const frame: any = {};
        frame.x = stats.x;
        frame.y = stats.y;
        criatura.arrayDespl[criatura.arrayDespl.length] = frame;
      }

      for (let i = 0; i < 10; i++) {
        const frame: any = {};
        frame.x = Math.max(40, Math.min(campoBatallaX - 40, stats.x - Math.round(varX / 10 * i)));
        frame.y = Math.max(60, Math.min(campoBatallaY - 30, stats.y - Math.round(varY / 10 * i)));
        criatura.arrayDespl[criatura.arrayDespl.length] = frame;
      }
    } else if (estado == 'rueda') {
      stats.estado = 'iniEspecial';
      stats.objetivo = statsObjetivo.id;
      criatura.rgEspecial = 0;
      stats.sprite = direccionAccion("espe");
      criatura.especial = 0;
      criatura.arrayDespl = [];
      const dist = Math.max(1, distanciaRel(statsObjetivo, stats));
      const stepX = (statsObjetivo.x - stats.x) * (dist + 55) / dist;
      const stepY = (statsObjetivo.y - stats.y) * (dist + 55) / dist;
      for (let i = 0; i < 16; i++) {
        const frame: any = {};
        frame.x = Math.max(40, Math.min(campoBatallaX - 40, stats.x + Math.round((stepX / 15) * i)));
        frame.y = Math.max(60, Math.min(campoBatallaY - 30, stats.y + Math.round((stepY / 15) * i)));
        criatura.arrayDespl[i] = frame;
      }

    } else if (estado == 'nova' || estado == 'empuje' || estado == 'curar') {
      stats.estado = 'iniEspecial';
      stats.objetivo = statsObjetivo.id;
      criatura.rgEspecial = 0;
      stats.sprite = direccionAccion("espe");
      criatura.especial = 0;
    }
  }

  function obtenerEquipo(equipo) {
    const retorno: any[] = [];
    for (const criatura of conjunto) {
      if (criatura.estado !== 'muerto' && criatura.equipo == equipo) {
        retorno.push(criatura);
      }
    }
    return retorno;
  }

  function cortarEquipo(equipo, id: string): any[] {
    const retorno: any[] = [];
    for (const criatura of equipo) {
      if (criatura.id != id && criatura.estado !== 'muerto') {
        retorno.push(criatura);
      }
    }
    return retorno;
  }

  function getObjetivo() {
    let objetivo = null;
    let i;

    for (const enemigo of statsEnemigo) {
      if (objetivo == null) {
        objetivo = enemigo;
        i = getDistancia(objetivo, stats);
      } else if (getDistancia(enemigo, stats) <= i) {
        objetivo = enemigo;
        i = getDistancia(objetivo, stats);
      }
    }

    return objetivo;
  }

  function getDistancia(objetivo, yo) {
    const obj = criaturas[objetivo.id];
    return Math.sqrt(Math.pow(Math.abs(objetivo.x - yo.x) - obj.ancho / 2, 2) + Math.pow(Math.abs(objetivo.y - yo.y) - obj.alto / 2, 2));
  }

  function distanciaRel(objetivo, yo) {
    return Math.sqrt(Math.pow(Math.abs(objetivo.x - yo.x), 2) + Math.pow(Math.abs(objetivo.y - yo.y), 2));
  }

  function variacion(x, y) {
    return Math.sqrt(Math.pow(x, 2) + Math.pow(y, 2));
  }

  function colisiones(X, Y) {
    bloqueadoAliado = false;
    bloqueadoAliadoX = false;
    bloqueadoAliadoY = false;
    bloqueadoEnemigo = false;
    bloqueadoEnemigoX = false;
    bloqueadoEnemigoY = false;
    bloqueadoObjetivo = false;
    bloqueadoObjetivoX = false;
    bloqueadoObjetivoY = false;

    let enemigos;
    enemigos = cortarEquipo(statsEnemigo, statsObjetivo.id);

    let posibleBloqueadoAliadoX = false;
    let posibleBloqueadoAliadoY = false;
    let posibleBloqueadoEnemigoX = false;
    let posibleBloqueadoEnemigoY = false;

    const seAlejaDe = (otro) => {
      const yaSolapado = Math.abs(stats.x - otro.x) < ancho && Math.abs(stats.y - otro.y) < alto;
      if (!yaSolapado) return false;
      const distActual = Math.pow(stats.x - otro.x, 2) + Math.pow(stats.y - otro.y, 2);
      const distNueva = Math.pow(X - otro.x, 2) + Math.pow(Y - otro.y, 2);
      return distNueva > distActual;
    };

    for (const aliado of statsAliado) {
      if (X < (aliado.x - ancho)) continue;
      if (X > (aliado.x + ancho)) continue;
      if (Y < (aliado.y - alto)) continue;
      if (Y > (aliado.y + alto)) continue;
      if (seAlejaDe(aliado)) continue;

      bloqueadoAliado = true;
      posibleBloqueadoAliadoX = true;
      posibleBloqueadoAliadoY = true;

      if (stats.y <= (aliado.y - alto) || stats.y >= (aliado.y + alto)) {
        posibleBloqueadoAliadoX = false;
        for (const aliado of statsAliado) {
          if (X > (aliado.x - ancho) && X < (aliado.x + ancho)
            && (stats.y > (aliado.y - alto) && stats.y < (aliado.y + alto))) {
            bloqueadoAliadoX = true;
          }
        }
      }

      if (!bloqueadoAliadoX) bloqueadoAliadoX = posibleBloqueadoAliadoX;

      if (stats.x <= (aliado.x - ancho) || stats.x >= (aliado.x + ancho)) {
        posibleBloqueadoAliadoY = false;
        for (const aliado of statsAliado) {
          if (Y > (aliado.y - alto) && Y < (aliado.y + alto)
            && (stats.x > (aliado.x - ancho) && stats.x < (aliado.x + ancho))) {
            bloqueadoAliadoY = true;
          }

        }
      }

      if (!bloqueadoAliadoY) bloqueadoAliadoY = posibleBloqueadoAliadoY;
    }

    for (const enemigo of enemigos) {
      if (X < (enemigo.x - ancho) || X > (enemigo.x + ancho)) continue;
      if (Y < (enemigo.y - alto) || Y > (enemigo.y + alto)) continue;
      if (seAlejaDe(enemigo)) continue;

      bloqueadoEnemigo = true;
      posibleBloqueadoEnemigoX = true;
      posibleBloqueadoEnemigoY = true;

      if (stats.y <= (enemigo.y - alto) || stats.y >= (enemigo.y + alto)) {
        posibleBloqueadoEnemigoX = false;
        for (const enemigo of enemigos) {
          if (X > (enemigo.x - ancho) && X < (enemigo.x + ancho)
            && (stats.y > (enemigo.y - alto) && stats.y < (enemigo.y + alto))) {
            bloqueadoEnemigoX = true;
          }

        }
      }
      if (!bloqueadoEnemigoX) bloqueadoEnemigoX = posibleBloqueadoEnemigoX;

      if (stats.x <= (enemigo.x - ancho) || stats.x >= (enemigo.x + ancho)) {
        posibleBloqueadoEnemigoY = false;
        for (const enemigo of enemigos) {
          if (Y < (enemigo.y - alto)) continue;
          if (Y > (enemigo.y + alto)) continue;
          if (stats.x < (enemigo.x - ancho)) continue;
          if (stats.x > (enemigo.x + ancho)) continue;

          bloqueadoEnemigoY = true;
        }
      }
      if (!bloqueadoEnemigoY) bloqueadoEnemigoY = posibleBloqueadoEnemigoY;
    }

    if (X < statsObjetivo.x + ancho && X > statsObjetivo.x - ancho && Y < statsObjetivo.y + alto && Y > statsObjetivo.y - alto) {

      bloqueadoObjetivo = true;

      if (X < statsObjetivo.x + ancho && X > statsObjetivo.x - ancho && stats.y < statsObjetivo.y + alto && stats.y > statsObjetivo.y - alto) {
        bloqueadoObjetivoX = true;
      }
      if (stats.x < statsObjetivo.x + ancho && stats.x > statsObjetivo.x - ancho && Y < statsObjetivo.y + alto && Y > statsObjetivo.y - alto) {
        bloqueadoObjetivoY = true;
      }
    }
  }

  function perseguir() {
    const moveVel = typeof stats.vel === "number" ? stats.vel : criatura.vel;
    if (moveVel <= 0) {
      Para();
      return;
    }

    function Aba() {
      desvioX = stats.x;
      desvioY = stats.y + moveVel;
      colisiones(desvioX, desvioY);
    }
    function Arr() {
      desvioX = stats.x;
      desvioY = stats.y - moveVel;
      colisiones(desvioX, desvioY);
    }
    function Der() {
      desvioX = stats.x + moveVel;
      desvioY = stats.y;
      colisiones(desvioX, desvioY);
    }
    function Izq() {
      desvioX = stats.x - moveVel;
      desvioY = stats.y;
      colisiones(desvioX, desvioY);
    }
    function desviar() {
      stats.x = desvioX;
      stats.y = desvioY;
    }

    const varX = statsObjetivo.x - stats.x;
    const varY = statsObjetivo.y - stats.y;
    let perseguirX = stats.x;
    let perseguirY = stats.y;

    const denom = Math.abs(varX) + Math.abs(varY);
    if (denom > 0) {
      perseguirX = stats.x + Math.round(moveVel * (varX / denom));
      perseguirY = stats.y + Math.round(moveVel * (varY / denom));
    }

    let desvioX;
    let desvioY;

    colisiones(perseguirX, perseguirY);

    if (!bloqueadoAliado && !bloqueadoEnemigo && !bloqueadoObjetivo) {
      stats.x = perseguirX;
      stats.y = perseguirY;
      stats.sprite = direccionSprite('perseguir');

    } else if ((!bloqueadoAliadoY && !bloqueadoEnemigoY && !bloqueadoAliadoX && !bloqueadoEnemigoX) &&
      (bloqueadoObjetivoY || bloqueadoObjetivoX)) {

      let desviarX = stats.x;
      let desviarY = stats.y;

      if (!bloqueadoObjetivoX) {
        criatObj = criaturas[stats.objetivo];
        if (stats.y < statsObjetivo.y) {
          if (Math.abs(statsObjetivo.y - stats.y) > Math.abs(perseguirY - stats.y)) {
            desviarY = perseguirY + Math.abs(perseguirY - statsObjetivo.y) - (criatura.alto / 2 + criatObj.alto / 2);
          } else {
            desviarY = perseguirY - Math.abs(perseguirY - statsObjetivo.y) - (criatura.alto / 2 + criatObj.alto / 2);
          }
        } else if (stats.y > statsObjetivo.y) {
          if (Math.abs(statsObjetivo.y - stats.y) > Math.abs(perseguirY - stats.y)) {
            desviarY = perseguirY - Math.abs(perseguirY - statsObjetivo.y) + (criatura.alto / 2 + criatObj.alto / 2);
          } else {
            desviarY = perseguirY + Math.abs(perseguirY - statsObjetivo.y) + (criatura.alto / 2 + criatObj.alto / 2);
          }
        }
        if (desviarY != stats.y) {
          stats.y = desviarY;
          stats.sprite = direccionSprite('perseguir');
          reaccion('perseguir');
        } else {
          Para();
        }
        return;

      } else if (!bloqueadoObjetivoY) {
        criatObj = criaturas[stats.objetivo];
        if (stats.x < statsObjetivo.x) {
          if (Math.abs(statsObjetivo.x - stats.x) > Math.abs(perseguirX - stats.x)) {
            desviarX = perseguirX + Math.abs(perseguirX - statsObjetivo.x) - (criatura.ancho / 2 + criatObj.ancho / 2);
          } else {
            desviarX = perseguirX - Math.abs(perseguirX - statsObjetivo.x) - (criatura.ancho / 2 + criatObj.ancho / 2);
          }
        } else if (stats.x > statsObjetivo.x) {
          if (Math.abs(statsObjetivo.x - stats.x) > Math.abs(perseguirX - stats.x)) {
            desviarX = perseguirX - Math.abs(perseguirX - statsObjetivo.x) + (criatura.ancho / 2 + criatObj.ancho / 2);
          } else {
            desviarX = perseguirX + Math.abs(perseguirX - statsObjetivo.x) + (criatura.ancho / 2 + criatObj.ancho / 2);
          }
        }
        if (desviarX != stats.x) {
          stats.x = desviarX;
          stats.sprite = direccionSprite('perseguir');
          reaccion('perseguir');
        } else {
          Para();
        }
        return;
      }

    } else if ((bloqueadoAliadoX || bloqueadoEnemigoX) && !bloqueadoObjetivo) {

      if (stats.sprite != 'moveArr' && stats.sprite != 'moveArrDer' && stats.sprite != 'moveArrIzq' && stats.sprite != 'moveAba' && stats.sprite != 'moveAbaDer' && stats.sprite != 'moveAbaIzq') {

        if (perseguirX > stats.x) {

          if (perseguirY > stats.y) {
            stats.sprite = 'moveAbaDer';
          } else {
            stats.sprite = 'moveArrDer';
          }
        } else {

          if (perseguirY > stats.y) {
            stats.sprite = 'moveAbaIzq';
          } else {
            stats.sprite = 'moveArrIzq';
          }
        }
        criatura.rgPerseg = 0;
      }

      if (stats.sprite == 'moveArr' || stats.sprite == 'moveArrDer' || stats.sprite == 'moveArrIzq') {
        Arr();
        if (bloqueadoAliadoY || bloqueadoEnemigoY) {
          Aba();
          if (bloqueadoAliadoY || bloqueadoEnemigoY) {
            Para();
          } else {
            desviar()
          }
        } else {
          desviar()
        }
      } else if (stats.sprite == 'moveAba' || stats.sprite == 'moveAbaDer' || stats.sprite == 'moveAbaIzq') {
        Aba();
        if (bloqueadoAliadoY || bloqueadoEnemigoY) {
          Arr();
          if (bloqueadoAliadoY || bloqueadoEnemigoY) {
            Para();
          } else {
            desviar()
          }
        } else {
          desviar()
        }
      } else {
        Para();
      }

      if (criatura.rgPerseg < 2) {
        criatura.rgPerseg++;
      } else {
        stats.sprite = direccionSprite('perseguir');
      }

    } else if ((bloqueadoAliadoY || bloqueadoEnemigoY) && !bloqueadoObjetivo) {

      if (stats.sprite != 'moveDer' && stats.sprite != 'moveArrDer' && stats.sprite != 'moveArrIzq' && stats.sprite != 'moveIzq' && stats.sprite != 'moveAbaDer' && stats.sprite != 'moveAbaIzq') {

        if (perseguirY > stats.y) {

          if (perseguirX > stats.x) {
            stats.sprite = 'moveArrDer';
          } else {
            stats.sprite = 'moveArrIzq';
          }
        } else {

          if (perseguirX > stats.x) {
            stats.sprite = 'moveAbaDer';
          } else {
            stats.sprite = 'moveAbaIzq';
          }
        }
        criatura.rgPerseg = 0;
      }

      if (stats.sprite == 'moveDer' || stats.sprite == 'moveArrDer' || stats.sprite == 'moveAbaDer') {
        Der();
        if (bloqueadoAliadoX || bloqueadoEnemigoX) {
          Izq();
          if (bloqueadoAliadoX || bloqueadoEnemigoX) {
            Para();
          } else {
            desviar()
          }
        } else {
          desviar()
        }
      } else if (stats.sprite == 'moveIzq' || stats.sprite == 'moveArrIzq' || stats.sprite == 'moveAbaIzq') {
        Izq();
        if (bloqueadoAliadoX || bloqueadoEnemigoX) {
          Der();
          if (bloqueadoAliadoX || bloqueadoEnemigoX) {
            Para();
          } else {
            desviar()
          }
        } else {
          desviar()
        }
      } else {
        Para();
      }

      if (criatura.rgPerseg < 2) {
        criatura.rgPerseg++;
      } else {
        stats.sprite = direccionSprite('perseguir');
      }

    } else {
      perseguirY = stats.y;
      colisiones(perseguirX, perseguirY);

      if (!bloqueadoAliadoX && !bloqueadoEnemigoX && !bloqueadoObjetivoX) {
        stats.x = perseguirX;
        stats.y = perseguirY;
        stats.sprite = direccionSprite('perseguir');
      } else {
        perseguirX = stats.x;
        perseguirY = denom > 0 ? Math.round(stats.y + moveVel * (varY / denom)) : stats.y;
        colisiones(perseguirX, perseguirY);
        if (!bloqueadoAliadoY && !bloqueadoEnemigoY && !bloqueadoObjetivoY) {
          stats.x = perseguirX;
          stats.y = perseguirY;
          stats.sprite = direccionSprite('perseguir');
        } else {
          Para();
        }
      }
    }

    reaccion('perseguir');
  }

  function huir() {
    const moveVel = typeof stats.vel === "number" ? stats.vel : criatura.vel;
    if (moveVel <= 0) {
      Para();
      return;
    }

    function desviar() {
      stats.x = desvioX;
      stats.y = desvioY;
    }

    let varX = statsObjetivo.x - stats.x;
    let varY = statsObjetivo.y - stats.y;
    if (varX === 0 && varY === 0) {
      varX = equipo === 1 ? 1 : -1;
    }
    const denom = Math.abs(varX) + Math.abs(varY);

    const huirX = Math.round(stats.x - moveVel * (varX / denom));
    const huirY = Math.round(stats.y - moveVel * (varY / denom));

    let desvioX;
    let desvioY;

    colisiones(huirX, huirY);

    if (!bloqueadoAliadoX && !bloqueadoEnemigoX && !bloqueadoAliadoY && !bloqueadoEnemigoY) {
      stats.x = huirX;
      stats.y = huirY;

    } else if ((!bloqueadoAliadoX && !bloqueadoEnemigoX) && (bloqueadoAliadoY || bloqueadoEnemigoY)) {

      if (varX == 0) {
        varX = random * 2 - 1;
        if (varX == 0) {
          varX = 1;
        }
      }

      desvioX = stats.x - Math.round(moveVel * (varX / Math.abs(varX)));
      desvioY = stats.y;
      colisiones(desvioX, desvioY);
      if (bloqueadoAliadoX || bloqueadoEnemigoX) {
        desvioX = stats.x + Math.round(moveVel * (varX / Math.abs(varX)));
        desvioY = stats.y;
        colisiones(desvioX, desvioY);
        if (bloqueadoAliadoX || bloqueadoEnemigoX) {
          Para();
        } else {
          desviar();
        }
      } else {
        desviar();
      }

    } else if ((!bloqueadoAliadoY && !bloqueadoEnemigoY) && (bloqueadoAliadoX || bloqueadoEnemigoX)) {

      if (varY == 0) {
        varY = random * 2 - 1;
        if (varY == 0) {
          varY = 1;
        }
      }

      desvioX = stats.x;
      desvioY = Math.round(stats.y - moveVel * (varY / Math.abs(varY)));

      colisiones(desvioX, desvioY);
      if (bloqueadoAliadoY || bloqueadoEnemigoY) {
        desvioX = stats.x;
        desvioY = Math.round(stats.y + moveVel * (varY / Math.abs(varY)));
        colisiones(desvioX, desvioY);
        if (bloqueadoAliadoY || bloqueadoEnemigoY) {
          Para();
        } else {
          desviar();
        }
      } else {
        desviar();
      }

    } else {
      Para();
    }
    reaccion('huir');
  }

  function Para() {
    moverVacio();
    stats.estado = 'parado';
    stats.sprite = direccionAccion('para');
  }

  function direccionSprite(estado) {

    if (criatura.rgSprite < 2 && stats.estado == 'perseguir' && estado == 'perseguir') {
      criatura.rgSprite++;
      return stats.sprite;
    }

    const variacionX = Math.abs(criatura.xAnterior - stats.x);
    const variacionY = Math.abs(criatura.yAnterior - stats.y);
    const margen = variacion(variacionX, variacionY);

    if (variacionX > 2 * variacionY) {

      if (criatura.xAnterior < stats.x) {
        return mover(margen, 'Der');
      }
      if (criatura.xAnterior > stats.x) {
        return mover(margen, 'Izq');
      }
    }

    if (variacionY > 2 * variacionX) {
      if (criatura.yAnterior < stats.y) {
        return mover(margen, 'Aba');
      }
      if (criatura.yAnterior > stats.y) {
        return mover(margen, 'Arr');
      }
    }

    if (criatura.xAnterior < stats.x && criatura.yAnterior < stats.y) {
      return mover(margen, 'AbaDer');
    }
    if (criatura.xAnterior < stats.x && criatura.yAnterior > stats.y) {
      return mover(margen, 'ArrDer');
    }
    if (criatura.xAnterior > stats.x && criatura.yAnterior < stats.y) {
      return mover(margen, 'AbaIzq');
    }
    if (criatura.xAnterior > stats.x && criatura.yAnterior > stats.y) {
      return mover(margen, 'ArrIzq');
    }
    return direccionAccion("para");
  }


  function mover(margen, direccion) {

    if (direccion != stats.sprite) {
      criatura.rgSprite = 0;
    } else {
      criatura.rgSprite++;
    }

    // if(margen > criatura.vel /10){                    
    return 'move' + direccion;
    // }else {
    //   return 'para' + direccion;
    // }
  }


  function direccionAccion(accion) {
    if (!statsObjetivo) {
      return accion + (equipo === 1 ? 'Der' : 'Izq');
    }

    const variacionX = Math.abs(stats.x - statsObjetivo.x);
    const variacionY = Math.abs(stats.y - statsObjetivo.y);

    if (variacionX > 2 * variacionY) {
      if (statsObjetivo.x > stats.x) {
        return accion + 'Der';
      }
      if (statsObjetivo.x < stats.x) {
        return accion + 'Izq';
      }
    }

    if (variacionY > 2 * variacionX) {
      if (statsObjetivo.y > stats.y) {
        return accion + 'Aba';
      }
      if (statsObjetivo.y < stats.y) {
        return accion + 'Arr';
      }
    }

    if (statsObjetivo.x > stats.x && statsObjetivo.y > stats.y) {
      return accion + 'AbaDer';
    }
    if (statsObjetivo.x > stats.x && statsObjetivo.y < stats.y) {
      return accion + 'ArrDer';
    }
    if (statsObjetivo.x < stats.x && statsObjetivo.y > stats.y) {
      return accion + 'AbaIzq';
    }
    if (statsObjetivo.x < stats.x && statsObjetivo.y < stats.y) {
      return accion + 'ArrIzq';
    }
    return accion + (equipo === 1 ? 'Der' : 'Izq');
  }

  function contarKill(idAtacante, idObjetivo) {
    const killer = idAtacante || stats.id;
    if (killer && idObjetivo && killer != idObjetivo) {
      muertesList.push(killer + ":" + idObjetivo);
    }
  }

  function moverVacio() {
    for (const criatura of conjunto) {
      if (criatura.id == stats.id || criatura.vida <= 0) continue;

      const cStats = criaturas[criatura.id];
      const sepAncho = Math.max(ancho + 2, ((ancho + (cStats ? cStats.ancho : ancho)) / 2) + 2);
      const sepAlto = Math.max(alto + 2, ((alto + (cStats ? cStats.alto : alto)) / 2) + 2);

      let intentos = 0;
      while (Math.abs(criatura.x - stats.x) < sepAncho && Math.abs(criatura.y - stats.y) < sepAlto && intentos < 5) {
        intentos++;
        const dx = Math.abs(criatura.x - stats.x);
        const dy = Math.abs(criatura.y - stats.y);

        if (dx === 0 && dy === 0) {
          stats.y = stats.y + (stats.y + sepAlto <= campoBatallaY - 30 ? sepAlto : -sepAlto);
        } else if (dx > dy) {
          if (criatura.x < stats.x) {
            stats.x = criatura.x + sepAncho;
          } else {
            stats.x = criatura.x - sepAncho;
          }
        } else {
          if (criatura.y < stats.y) {
            stats.y = criatura.y + sepAlto;
          } else {
            stats.y = criatura.y - sepAlto;
          }
        }

        stats.x = Math.max(40, Math.min(campoBatallaX - 40, stats.x));
        stats.y = Math.max(60, Math.min(campoBatallaY - 30, stats.y));
      }
    }
  }

  function golpe(atacante, objetivo, dmgVal) {
    if (!objetivo || objetivo.estado === 'muerto') return;
    danoCausado(atacante, objetivo, dmgVal);
    objetivo.golpe = Math.max(1, dmgVal);
  }

  function magia(atacante, objetivo, dmgVal) {
    if (!objetivo || objetivo.estado === 'muerto') return;
    danoCausado(atacante, objetivo, dmgVal);
    objetivo.magia = Math.max(1, dmgVal);
  }

  function danoCausado(atacante, objetivo, rawDmg) {
    if (!objetivo || objetivo.estado === 'muerto') return;
    const wasAlive = objetivo.vida > 0;
    const dmg = Math.max(1, rawDmg);
    objetivo.vida = objetivo.vida - dmg;
    if (wasAlive && objetivo.vida <= 0) {
      contarKill(atacante && atacante.id, objetivo.id);
    }
    if (atacante && atacante.golpeMax < dmg) atacante.golpeMax = dmg;
  }

  function cura(objetivo, cura) {
    const c = criaturas[objetivo.id];
    const vidaOrig = objetivo.vida;
    objetivo.vida = objetivo.vida + cura;
    const vida = criaturas[objetivo.id].vida;
    if (objetivo.vida > vida) {
      cura = vida - vidaOrig;
      objetivo.vida = vida;
    }
    objetivo.cura = cura;
    if (c.curaMax < cura) c.curaMax = cura;
  }

  function efectoElemento(objetivo, efecto, fraccion) {
    if (!efecto || !objetivo) return;
    let rgEfecto = 0;
    let fuegoDano = 0;

    if (efecto == "fuego") {
      rgEfecto = 36;
      const objDef = (typeof objetivo.def === "number" ? objetivo.def : (criaturas[objetivo.id] && criaturas[objetivo.id].def)) || 1;
      fuegoDano = Math.max(2, Math.round(criatura.poder * fraccion * 0.35 * objDef));

    } else if (efecto == "rayo") {
      rgEfecto = 5;

    } else if (efecto == "hielo") {
      rgEfecto = 15;

    } else if (efecto == "veneno") {
      rgEfecto = 200;

    } else if (efecto == "piedra") {
      objetivo = stats;
      rgEfecto = 50;

    } else if (efecto == "naturaleza") {
      objetivo = stats;
      rgEfecto = 5;
      cura(stats, Math.round(criatura.poder * fraccion));
    } else {
      return;
    }

    const obj: any = {
      efecto,
      rgEfecto,
      casterId: stats.id,
    };
    if (fuegoDano > 0) obj.dano = fuegoDano;
    if (typeof objetivo.efecto != 'undefined' && objetivo.efecto != null) {
      objetivo.efecto[objetivo.efecto.length] = obj;
    } else {
      objetivo.efecto = [obj];
    }
  }
}

function equipar(criaturas, equipo) {
  let x;
  let y;

  const criaturasRetorno: any[] = [];

  for (let i = 0; i < criaturas.length; i++) {
    const gx = Math.max(0, Math.min(2, Number(criaturas[i].x) || 0));
    const gy = Math.max(0, Math.min(4, Number(criaturas[i].y) || 0));
    const dist = campoBatallaY / 8;
    y = gy * dist + (campoBatallaY - dist * 4) / 2;
    if (equipo == 1) {
      x = gx * dist + 400;
    } else {
      x = campoBatallaX - (gx * 100 + 400);
    }

    criaturasRetorno[i] = {
      id: criaturas[i].id,
      equipo: equipo,
      vida: criaturas[i].vida,
      vel: criaturas[i].vel,
      arm: criaturas[i].arm,
      def: criaturas[i].def,
      y: y,
      x: x,
      estado: 'parado',
      sprite: equipo === 1 ? 'paraDer' : 'paraIzq',
      z: 0
    };
  }

  return criaturasRetorno;
}

function criaturasBatalla(equipo) {
  const criaturas: any = {};

  for (var i = 0; i < equipo.length; i++) {
    const criatura = equipo[i];
    const fuerza = Number(criatura.fuerza) || 0;
    const magia = Number(criatura.magia) || 0;
    const agilidad = Number(criatura.agilidad) || 0;
    const reflejos = Number(criatura.reflejos) || 0;
    const constitucion = Math.max(1, Number(criatura.constitucion) || 1);
    const defensa = Number(criatura.defensa) || 0;
    const reaccion = Number(criatura.reaccion) || 0;
    criatura.fuerza = fuerza;
    criatura.magia = magia;
    criatura.agilidad = agilidad;
    criatura.reflejos = reflejos;
    criatura.constitucion = constitucion;
    criatura.defensa = defensa;
    criatura.reaccion = reaccion;

    criatura.rgAtaque = 999;
    criatura.rgParado = 0;
    criatura.rgEspecial = 999;
    criatura.especial = 999;
    criatura.rgMovimiento = 0;

    criatura.golpeMax = 0;
    criatura.curaMax = 0;
    criatura.dano = Math.max(5, Math.round(fuerza * 2));
    criatura.ataq = Math.max(24, Math.round(50 - agilidad / 4));
    criatura.vel = agilidad / 10 + 4;
    criatura.reac = 20 - reaccion / 8;
    criatura.alto = 30;
    criatura.ancho = 25;
    criatura.efecto = null;
    criatura.vida = constitucion * 10;
    criatura.arm = Math.max(0.25, (100 - (reflejos / 2)) / 100);
    criatura.def = Math.max(0.25, (100 - (defensa / 2)) / 100);
    criatura.alcance = 30;
    criatura.poder = Math.max(5, Math.round(magia * 2));
    criatura.reacEspecial = 250;

    if (typeof criatura.clase == 'undefined' || criatura.clase == '') {
      criatura.clase = 'barbaro';
    }
    if (criatura.actitud != 'agresivo' && criatura.actitud != 'cauto') {
      criatura.actitud = 'moderado';
    }

    const clasePrincipal = ((criatura.clases || "").split(";")[0] || "").split(":")[0];
    if (clasePrincipal && clasePrincipal != criatura.clase)
      criatura.reac = criatura.reac + 5;

    if (criatura.clase == 'barbaro') {
      criatura.vel = criatura.vel * 1.2;

    } else if (criatura.clase == 'arquero') {
      criatura.alcance = 300;
      criatura.arm = (150 - (criatura.reflejos / 2)) / 100;
      criatura.def = (150 - (criatura.defensa / 2)) / 100;
      criatura.velocidadProyectil = VPArquero;

    } else if (criatura.clase == 'mago') {
      criatura.vida = criatura.constitucion * 3;
      criatura.alcance = 200;
      criatura.arm = (150 - (criatura.reflejos / 2)) / 100;
      criatura.velocidadProyectil = VPMAGO;
      criatura.vel = criatura.agilidad / 20 + 3;

    } else if (criatura.clase == 'healer') {
      criatura.alcance = 200;
      criatura.arm = (150 - (criatura.reflejos / 2)) / 100;
      criatura.def = (150 - (criatura.defensa / 2)) / 100;
      criatura.velocidadProyectil = VPMAGO;

    } else if (criatura.clase == 'paladin') {
      criatura.vida = criatura.constitucion * 11;
      criatura.arm = Math.max(0.2, (90 - (criatura.reflejos / 2)) / 100);
      criatura.def = Math.max(0.2, (90 - (criatura.defensa / 2)) / 100);

    } else if (criatura.clase == 'shinobi') {
      criatura.vel = criatura.vel * 1.25;
      criatura.ataq = Math.max(20, Math.round(criatura.ataq * 0.85));
      criatura.arm = Math.max(0.2, (90 - (criatura.reflejos / 2)) / 100);
    }

    if (criatura.raza == 'goblin' || criatura.raza == 'duende') {
      criatura.poder = criatura.poder * 1.5;
      criatura.dano = criatura.dano * 0.7;
      criatura.vel = criatura.vel * 0.8;
    }

    if (criatura.mutacion == "ojos") {
      criatura.reacEspecial = Math.round(criatura.reacEspecial * 0.75);
    } else if (criatura.mutacion == "alas") {
      criatura.vel = Math.round(criatura.vel * 1.5);
    } else if (criatura.mutacion == "marca") {
      criatura.dano = Math.round(criatura.dano * 1.2);
      criatura.poder = Math.round(criatura.poder * 1.2);
    } else if (criatura.mutacion == "cuernos") {
      criatura.dano = Math.round(criatura.dano * 1.25);
      criatura.reac = Math.max(8, criatura.reac - 2);
    } else if (criatura.mutacion == "escamas") {
      criatura.vida = Math.round(criatura.vida * 1.15);
      criatura.arm = Math.max(0.2, +(criatura.arm * 0.85).toFixed(3));
    }

    const criaturaId = equipo[i].id
    criaturas[criaturaId] = criatura;
  }

  return criaturas;
}

function ordenarIniciativa(criaturas, equipo1, equipo2) {
  const interleaved: any[] = [];
  const maxLen = Math.max(equipo1.length, equipo2.length);
  for (let idx = 0; idx < maxLen; idx++) {
    if (equipo1[idx]) interleaved.push(equipo1[idx]);
    if (equipo2[idx]) interleaved.push(equipo2[idx]);
  }

  const equipos = interleaved
    .map((unit, orderIdx) => {
      const c = criaturas[unit.id] || {};
      const iniciativa = (Number(c.agilidad) || 0) + (Number(c.reaccion) || 0);
      return { unit, iniciativa, orderIdx };
    })
    .sort((a, b) => {
      if (b.iniciativa !== a.iniciativa) return b.iniciativa - a.iniciativa;
      return a.orderIdx - b.orderIdx;
    })
    .map((entry) => entry.unit);

  for (let k = 0; k < equipos.length; k++) {
    const criaturaId = equipos[k].id;
    if (!criaturaId) throw new Error("!criaturaId " + k);

    const criatura = criaturas[criaturaId];
    if (!criatura) throw new Error("!criatura " + criaturaId);

    criatura.i = k;
    equipos[k].z = k;
  }

  return equipos;
}