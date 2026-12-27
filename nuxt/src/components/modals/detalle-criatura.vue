<template>
  <v-dialog
    v-model="criaturaDialog.model"
    id="detalleCriatura"
    class="bloque contenedor movil"
  >
    <v-card>
      <div class="titulo">
        <span id="nombre"></span>
        "
        <div id="apodoDetalles" class="apodoInput" contenteditable></div>
        "
        <div class="maximizar" onclick="detalles();"></div>
      </div>

      <div class="cuerpo tabla innerTabla20" style="font-weight: bold">
        <table style="width: 100%; height: 100%; overflow: hidden">
          <tbody>
            <tr>
              <td id="aspectoDiv" class="alturaCanvas" width="1%"></td>

              <td width="20%">
                <table class="tablaIn">
                  <tbody>
                    <tr class="UnHighLight">
                      <td>Nivel:</td>
                      <td id="nivel" style="text-align: right">
                        {{ criatura && criatura.lvl }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Raza:</td>
                      <td id="raza" style="text-align: right">
                        {{ criatura && criatura.raza }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Clase:</td>
                      <td id="clase" style="text-align: right">
                        {{ criatura && criatura.clase }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Elemento:</td>
                      <td id="elemento" style="text-align: right">
                        {{ criatura && criatura.elem }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Mutación:</td>
                      <td id="mutacion" style="text-align: right">
                        {{ criatura && criatura.muta }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>

              <td width="20%">
                <table class="tablaIn">
                  <tbody>
                    <tr class="UnHighLight">
                      <td>Fuerza:</td>
                      <td id="fuerza" style="text-align: right">
                        {{ criatura && criatura.fuerza }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Magia:</td>
                      <td id="magia" style="text-align: right">
                        {{ criatura && criatura.magia }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Agilidad:</td>
                      <td id="agilidad" style="text-align: right">
                        {{ criatura && criatura.agilidad }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Reflejos:</td>
                      <td id="reflejos" style="text-align: right">
                        {{ criatura && criatura.reflejos }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Constitucion:</td>
                      <td id="constitucion" style="text-align: right">
                        {{ criatura && criatura.contitucion }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Defensa:</td>
                      <td id="defensa" style="text-align: right">
                        {{ criatura && criatura.defensa }}
                      </td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Reacciín:</td>
                      <td id="reaccion" style="text-align: right">
                        {{ criatura && criatura.reaccion }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>

              <!-- <td id="graficoCriatInner" width="20%" style="display: none">
              <table id="graficoCriat">
                <thead>
                  <tr>
                    <td></td>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                    <th scope="col"></th>
                  </tr>
                </thead>
                <tbody>
                  <tr id="graficoCriatFrescura">
                    <th scope="row">Fresc</th>
                  </tr>
                  <tr id="graficoCriatMotivacion">
                    <th scope="row">Motiv</th>
                  </tr>
                  <tr id="graficoCriatMedia">
                    <th scope="row">Ø</th>
                  </tr>
                  <tr id="graficoCriatXp">
                    <th scope="row">Exp</th>
                  </tr>
                </tbody>
              </table>
              <div id="graficoCriat"></div>
            </td> -->

              <td width="20%">
                <table class="tablaIn">
                  <tbody>
                    <tr class="UnHighLight">
                      <td></td>
                      <td style="text-align: right">temp.</td>
                      <td style="text-align: right">total</td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Batallas:</td>
                      <td id="batallasTemp" style="text-align: right"></td>
                      <td id="batallasTotal" style="text-align: right"></td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Bajas:</td>
                      <td id="bajasTemp" style="text-align: right"></td>
                      <td id="bajasTotal" style="text-align: right"></td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Muertes:</td>
                      <td id="muertesTemp" style="text-align: right"></td>
                      <td id="muertesTotal" style="text-align: right"></td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Ratio:</td>
                      <td id="ratioTemp" style="text-align: right"></td>
                      <td id="ratioTotal" style="text-align: right"></td>
                    </tr>
                  </tbody>
                </table>
              </td>
              <td width="20%">
                <table class="tablaIn">
                  <tbody>
                    <tr class="UnHighLight">
                      <td>País:</td>
                      <td id="pais" style="text-align: right"></td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Media:</td>
                      <td id="media" style="text-align: right"></td>
                    </tr>
                    <tr class="UnHighLight">
                      <td>Valor</td>
                      <td id="valor" style="text-align: right"></td>
                    </tr>
                    <tr>
                      <td style="width: 100%">
                        <button
                          style="float: right"
                          onclick="equipoJs.botonVender();"
                        >
                          Vender
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </v-card>
  </v-dialog>
</template>

<script lang="ts">
import Vue from "vue";
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";
import store from "@/store";

import { Criatura } from "../../../../api/src/models/criatura";

export default Vue.extend({
  name: "DetalleCriatura",
  data() {
    const data = {
      criaturaDialog: store.criaturaDialog
    };
    return data as typeof data & {
      criatura?: Criatura;
    };
  },
  computed: {
    storeCriaturaId(): string | undefined {
      return this.criaturaDialog.id;
    },
    storeCriatura(): Criatura | undefined {
      return this.criaturaDialog.criatura;
    },
  },
  asyncComputed: {
    async criatura(): Promise<Criatura | undefined> {
      const storeCriaturaId = this.storeCriaturaId;
      const storeCriatura = this.storeCriatura;

      if (storeCriatura) return storeCriatura;

      if (storeCriaturaId) {
        const req = API_URL + "/criatura/" + storeCriaturaId;
        const response = await axios.get(req);
        return response.data;
      }
    },
  },
});
</script>