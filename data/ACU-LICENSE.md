# Geographic data: Porto do Açu
© OpenStreetMap contributors, https://www.openstreetmap.org/copyright
Open Database License (ODbL) 1.0: https://opendatacommons.org/licenses/odbl/1-0/
The derivative geographic database `acu-geo.json` and equivalent `../acu-map.js` are distributed under ODbL 1.0.
Source: https://api.openstreetmap.org/api/0.6/map?bbox=-41.045,-21.905,-40.94,-21.81
Snapshot: 16 December 2026 (download, not survey date).
Transformation: rough local east/north projection, coastline stitching/clipping, triangulation, selective tags; see tools/build-acu-map.py. No contributor/account metadata retained.
Stylized meshes, assumed building heights, invented yard details, gameplay tests, cargo and vessel physics are not surveyed nautical data and are not intended for navigation. The DHN raster/ENC and Google imagery/models have not been copied or included.
Alpha 0.8.4: `tools/add-acu-slips.py` introduces nine original schematic navigable dársenas to the game map. Original OSM projection retained; the slip dimensions, numbering, precise positions, occupied boats, assigned sides and details are illustrative assumptions, NOT surveyed data. Public references for the existence of nine slips and covered operations: https://bport.com.br/servicos/ and https://portodoacu.com.br/wp-content/uploads/2018/02/Porto_do_Acu_T-Mult.pdf (p. 14).

## Macaé, Imbetiba and Santana islands
The derivative database in `../macae-map.js` is © OpenStreetMap contributors, distributed under ODbL 1.0. Local snapshot dated 17 December 2026. See `../tools/build-macae.py` for three source bounding boxes, geometry simplification, clipping, elevation approximations and triangulation. The application and fictional game assets are separate from the geographic database.

## Alpha 0.9.20

The version 3 overlay in `tools/add-acu-slips.py` replaces the split groups with nine 25 m by 70 m openings on one reach. The OSM snapshot dates above are unchanged. The pier placements, operating sides, depths and cranes in the game are schematic. Models were constructed procedurally. No photographs or charts were embedded.

- [Porto do Açu, operational parameters, February 2026](https://portodoacu.com.br/wp-content/uploads/2026/02/PARAMETROS-Ingles-FEV26-1.pdf) and [Capitania dos Portos de Macaé, terminal characteristics](https://www.marinha.mil.br/cpm/sites/www.marinha.mil.br.cpm/files/banner/11.-ANEXO-A-CARACTERISTICAS-DOS-PORTOS-E-TERMINAIS-NPCP-CPM.pdf)
- [B-Port, equipment](https://bport.com.br/servicos/), [Navship, Açu branch](https://navship.com.br/grupo-chouest/) and [Portos e Navios, ATLAS dimensions](https://www.portosenavios.com.br/noticias/ind-naval-e-offshore/b-port-recebe-dique-flutuante-atlas)
- [DOME, five berths](https://dome.services/dome-expande-o-cais-e-passa-a-operar-com-cinco-bercos/) and [TLA](https://dome.services/dome-tla/)
- [Petrobras, Imbetiba piers](https://petrobras.com.br/pt/quem-somos/porto-de-macae)

### Macaé to Porto do Açu

The connected coastline in `../macae-map.js` (`MacaeMap.coast`) is a derivative database distributed under ODbL 1.0, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The way IDs and coordinate processing are in `../tools/build-coast.py`. The script reads public OSM coastline ways, projects their coordinates, stitches them to the local harbour geometry and triangulates the result. Run it from the repository root after regenerating the local maps and before rebuilding the offline HTML.
