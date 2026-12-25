import {fixture,lifecycle} from './solid-harness.mjs';
import {readFileSync} from 'node:fs';
import * as professional from '../src/ziweiProfessional.js';import * as base from '../src/ziweiBase.js';import * as palace from '../src/ziweiPalaceReading.js';import * as periodFlight from '../src/ziweiPeriodFlightSource.js';import * as routes from '../src/ziweiFlightRoutes.js';import * as question from '../src/ziweiQuestion.js';import * as navigation from '../src/ziweiDecadeYearNavigation.js';
import * as periodBasis from '../src/ziweiPeriodBasis.js';
import * as queryNavigation from '../src/ziweiQueryNavigation.js';
import * as starLookup from '../src/ziweiStarLookup.js';
import * as birthCalendar from '../src/ziweiBirthCalendar.js';
import * as boardLayer from '../src/ziweiBoardLayer.js';
import * as natalPair from '../src/ziweiNatalPairComparison.js';
import * as natalPairNavigation from '../src/ziweiNatalPairNavigation.js';
import * as topicPalaceNavigation from '../src/ziweiTopicPalaceNavigation.js';
import * as readingNavigation from '../src/ziweiReadingNavigation.js';
import * as natalMetadata from '../src/ziweiNatalMetadata.js';
import * as calculationScope from '../src/ziweiCalculationScope.js';
import * as layerStar from '../src/ziweiLayerStarIdentity.js';
import * as boardNavigation from '../src/ziweiBoardNavigation.js';
import * as lifeReading from '../src/ziweiLifeReading.js';

// Mount the real main-board setup/lifecycle while omitting child rendering.
// All calculations and input invalidation remain the production functions.
export function professionalLifecycle({buildAsync,migrationLoader,layerPalaceLoader,layerStarLoader}={}){

 const deps={ziweiProfessionalChart:buildAsync?{...professional,buildProfessionalChartAsync:buildAsync}:professional,ziweiTopicCatalog:professional,ziweiProfessional:buildAsync?{...professional,buildProfessionalChartAsync:buildAsync}:professional,ziweiBase:base,ziweiPalaceReading:palace,ziweiPeriodFlightSource:periodFlight,ziweiFlightRoutes:routes,ziweiQuestion:question,ziweiDecadeYearNavigation:navigation,ziweiQueryNavigation:queryNavigation,ziweiStarLookup:starLookup,ziweiBirthCalendar:birthCalendar,ziweiBoardLayer:boardLayer,ziweiNatalPairComparison:natalPair,ziweiNatalPairNavigation:natalPairNavigation,locations:JSON.parse(readFileSync(new URL('../src/data/ziweiLocations.json',import.meta.url),'utf8'))};
 deps.ziweiPeriodBasis=periodBasis;
 deps.ziweiTopicPalaceNavigation={...topicPalaceNavigation,...(migrationLoader?{loadZiweiMigrationNavigation:migrationLoader}:{}),...(layerPalaceLoader?{loadZiweiLayerPalaceNavigation:layerPalaceLoader}:{})};
 deps.ziweiReadingNavigation=readingNavigation;
 deps.ziweiNatalMetadata=natalMetadata;
 deps.ziweiCalculationScope=calculationScope;
 deps.ziweiLayerStarIdentity=layerStarLoader?{...layerStar,loadZiweiLayerStarNavigation:layerStarLoader}:layerStar;
 deps.ziweiBoardNavigation=boardNavigation;
 deps.ziweiLifeReading=lifeReading;
 const Component=fixture('ZiweiProfessional',Object.assign({},...Object.values(deps))),node=type=>({type,children:[],parent:null});let state;
 const renderer=lifecycle();
 const app=renderer.createApp({setup(){state=Component.setup({}, {expose(){}});return ()=>null;}});app.mount(node('root'));
 return {state,unmount:()=>app.unmount()};
}

export async function setProfessionalInput(state,extra={}){
 state.form.value={...state.form.value,date:'1986-12-31',time:'12:00',gender:'男',recordBasis:'standard-beijing',calculationBasis:'standard-beijing',dayBoundary:'midnight',rangeEnd:'',ageDivide:'normal',...extra};await state.create();
}

