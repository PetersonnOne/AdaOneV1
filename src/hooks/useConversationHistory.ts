import { useState, useEffect, useCallback } from 'react';
import { Conversation } from '../types';
import { 
  conversationHistoryService, 
  ConversationFilter, 
  ConversationSortOptions, 
  ConversationTag, 
  StorageOptimizationResult, 
  StorageStatistics 
} from '../services/ConversationHistoryService';

export interface UseConversationHistoryOptions {
  autoLoadTags?: boolean;
  autoLoadStatistics?: boolean;
}

export interface UseConversationHistoryReturn {
  // Tags management
  tags: ConversationTag[];
  isLoadingTags: boolean;
  tagsError: string | null;
  
  // Storage statistics
  statistics: StorageStatistics | null;
  isLoadingStatistics: boolean;
  statisticsError: string | null;
  
  // Operations
  searchConversations: (query: string, options?: { includeMessages?: boolean }) => Promise<Conversation[]>;
  filterConversations: (filter: ConversationFilter) => Promise<Conversation[]>;
  deleteConversations: (conversationIds: string[]) => Promise<void>;
  deleteConversationsByFilter: (filter: ConversationFilter) => Promise<number>;
  cleanupOldConversations: (retentionDays: number) => Promise<number>;
  deleteEmptyConversations: () => Promise<number>;
  
  // Tags operations
  createTag: (name: string, color: string) => Promise<ConversationTag>;
  deleteTag: (tagId: string) => Promise<void>;
  addTagToConversation: (conversationId: string, tagId: string) => Promise<void>;
  removeTagFromConversation: (conversationId: string, tagId: string) => Promise<void>;
  getConversationsByTag: (tagId: string) => Promise<Conversation[]>;
  
  // Storage operations
  optimizeStorage: () => Promise<StorageOptimizationResult>;
  compactConversationHistory: () => Promise<void>;
  
  // Utility operations
  sortConversations: (conversations: Conversation[], options: ConversationSortOptions) => Conversation[];
  mergeConversations: (conversationIds: string[], newTitle: string) => Promise<Conversation>;
  
  // Refresh functions
  refreshTags: () => Promise<void>;
  refreshStatistics: () => Promise<void>;
}

export const useConversationHistory = (options: UseConversationHistoryOptions = {}): UseConversationHistoryReturn => {
  const { autoLoadTags = true, autoLoadStatistics = false } = options;

  // Tags state
  const [tags, setTags] = useState<ConversationTag[]>([]);
  const [isLoadingTags, setIsLoadingTags] = useState(false);
  const [tagsError, setTagsError] = useState<string | null>(null);

  // Statistics state
  const [statistics, setStatistics] = useState<StorageStatistics | null>(null);
  const [isLoadingStatistics, setIsLoadingStatistics] = useState(false);
  const [statisticsError, setStatisticsError] = useState<string | null>(null);

  // Load tags
  const refreshTags = useCallback(async (): Promise<void> => {
    setIsLoadingTags(true);
    setTagsError(null);

    try {
      const loadedTags = await conversationHistoryService.getAllTags();
      setTags(loadedTags);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load tags';
      setTagsError(errorMessage);
      console.error('Failed to load tags:', error);
    } finally {
      setIsLoadingTags(false);
    }
  }, []);

  // Load statistics
  const refreshStatistics = useCallback(async (): Promise<void> => {
    setIsLoadingStatistics(true);
    setStatisticsError(null);

    try {
      const loadedStatistics = await conversationHistoryService.getStorageStatistics();
      setStatistics(loadedStatistics);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to load statistics';
      setStatisticsError(errorMessage);
      console.error('Failed to load statistics:', error);
    } finally {
      setIsLoadingStatistics(false);
    }
  }, []);

  // Auto-load on mount
  useEffect(() => {
    if (autoLoadTags) {
      refreshTags();
    }
  }, [autoLoadTags, refreshTags]);

  useEffect(() => {
    if (autoLoadStatistics) {
      refreshStatistics();
    }
  }, [autoLoadStatistics, refreshStatistics]);

  // Search conversations
  const searchConversations = useCallback(async (
    query: string, 
    options?: { includeMessages?: boolean }
  ): Promise<Conversation[]> => {
    try {
      return await conversationHistoryService.searchConversations(query, options);
    } catch (error) {
      console.error('Failed to search conversations:', error);
      throw error;
    }
  }, []);

  // Filter conversations
  const filterConversations = useCallback(async (filter: ConversationFilter): Promise<Conversation[]> => {
    try {
      return await conversationHistoryService.filterConversations(filter);
    } catch (error) {
      console.error('Failed to filter conversations:', error);
      throw error;
    }
  }, []);

  // Delete conversations
  const deleteConversations = useCallback(async (conversationIds: string[]): Promise<void> => {
    try {
      await conversationHistoryService.deleteConversations(conversationIds);
      // Refresh statistics if they're loaded
      if (statistics) {
        await refreshStatistics();
      }
    } catch (error) {
      console.error('Failed to delete conversations:', error);
  };
};tistics,
hSta    refresshTags,
    refrens
nctio fush  // Refre,
    
  versationseCon
    mergions,ortConversatons
    serati optility/ U /
      nHistory,
 nversatiotCoac    compe,
toragimizeSs
    opt operation/ Storage /    
   ionsByTag,
nversat
    getCosation,omConverremoveTagFrtion,
    rsaveTagToConag,
    addeT delet
   ag,
    createT operations/ Tags 
    /ons,
   versatiteEmptyCon dele
   rsations,veleanupOldCon   c
 ByFilter,onsversatieteCon,
    delionssatleteConver,
    deonsrsatierConve
    filtions,atarchConversons
    serati Ope//   
    or,
 tatisticsErr
    sistics,adingStat  isLotistics,
  ta
    sError,ags
    tLoadingTags,
    is
    tags,/ State  /n {
  etur
  rtics]);
efreshStatis rstatistics,, [ }
    }
 rror;hrow e
      terror);ons:', conversatige ed to mer'Failsole.error(con) {
      tch (error    } caon;
rsatimergedConvern       retu }
s();
     atisticStait refresh
        awcs) {statisti (ng
      ifgimer after isticssh stat   // Refree);
   Ids, newTitlconversations(ationergeConversvice.mistorySernHsatio conver awaiton =tinversaedCost merg  con    try {
  
  sation> => {e<Converromisring
  ): PewTitle: st, 
    nng[]s: striversationId
    conback(async (= useCallions onversatgeC const merons
 rsationve/ Merge c

  / }, []);options);
 ns, (conversatioversationsce.sortConHistoryServionnversati return co {
    =>on[]rsativeCon: tions
  )sationSortOpnverions: Coopt  
  ], onversation[tions: C   conversaback((
  = useCallationsersrtConvst socon  ersations
 Sort convs]);

  //tistictareshS ref[statistics,  }, r;
    }
hrow erro   terror);
   istory:', ersation honv co compact'Failed tor(.errole
      consh (error) {catc    } 
      }
tics();shStatis await refre      {
 ics) f (statist      ing
r compactitistics afteesh sta    // Refr
  istory();ationHonverscompactCService.nHistorynversatiowait co{
      a   try id> => {
 se<vorominc (): Pck(asyeCallbatory = usistionHonversactCpaonst comistory
  cation ht convers // Compac

 eshTags]); refrstics,efreshStatistics, r [stati   }
  },
 error;hrow );
      t', errore: storagze to optimied'Fail.error(   console
   ror) {catch (er} 
     result;      return);
hTags(esefrit r  awa    ;
      }
()Statistics refresh    await
    ics) {f (statistion
      i optimizatd tags aftertatistics anRefresh s    // age();
  izeStorce.optimtoryServiersationHis= await convresult  const 
     try { {
    nResult> =>timizatiose<StorageOpnc (): Promiback(asyuseCallge = razeStost optimi conorage
 Optimize st);

  //  }, [];
    }
 ror er
      throw;g:', error)ons by taersati convo get('Failed te.error  consol
    (error) {  } catch 
  d);gIg(taTaversationsByice.getConnHistoryServversatio conaiteturn aw      r

    try {ion[]> => {nversatise<Cog): Promintrnc (tagId: sback(asyeCallnsByTag = ustConversatiot getag
  consations by convers // Get }, []);

 
      }
 error;      throw);
orerrion:', satm convere tag froovo remiled terror('Fa  console.   rror) {
 tch (e;
    } cad, tagId)ationIers(convversationromConagFmoveTice.reoryServersationHistit conv     awa    try {
 id> => {
: Promise<voring): sting, tagId strversationId:(connc syk(aseCallbacation = ursmConveeTagFromov  const reon
onversati cfrommove tag  // Re;

 
  }, []) }   r;
 erro  throw);
    oration:', erronversag to cd to add taile.error('F consoler) {
      catch (erro  }d);
  , tagIsationIderion(convToConversatce.addTagstoryServiersationHionvawait c{
      ry 
    toid> => {romise<v P string):d:string, tagItionId: onversaasync (callback( = useCversationddTagToCon  const anversation
tag to co Add  //, []);

  }
  }rror;
       throw e
  ;rror)ag:', e to delete tiledr('Farrosole.e{
      conh (error)  catc    }= tagId));
d !=g => tag.ier(talt.firev(prev => pTags    set);
  g(tagId.deleteTaicetoryServsationHiser convwait     a
 
    try { {se<void> =>miring): Pro: sttagIdnc (ack(asyseCallbTag = u deleteag
  const Delete t
  //]);

  }, [r;
    }rrorow e   thor);
   g:', errte tad to crea'Faile.error(     consoleerror) {
    } catch (;
 eturn newTag]);
      rewTag, nprev [...rev =>ags(psetT   );
   lor, coTag(namevice.createorySertionHistit conversaTag = awanewst  con {
        tryag> => {
 nTrsationveise<Cotring): Prom color: s string,c (name:llback(asynTag = useCa create
  constate tag/ Crecs]);

  /stireshStati, refatistics}
  }, [st  rror;
   ehrow     t;
 ', error)versations: conlete emptyd to derror('Failesole.e   con{
   r) rroatch (ent;
    } cCourn deleted   retu      }
   tistics();
freshSta await re{
       ics) f (statistd
      ire loadehey' tstics ifti Refresh sta    //);
  sations(tyConvere.deleteEmpServictionHistoryrsaconve= await eletedCount const d     
 
    try {=> {> mise<number: Pro()(async  useCallbackons =yConversatileteEmptconst desations
  erempty conv/ Delete  /

 ]);shStatisticss, refretatistic
  }, [s    }rror;
ow e    thr
  ror);tions:', er conversaldo cleanup oiled tFa.error('ole  cons {
    or)ch (err
    } catdCount;urn delete   ret        }
 ics();
hStatistait refres      aw  istics) {
tat  if (sloaded
    they're ics if tist Refresh sta//    );
  ntionDaysations(retenversupOldCoeanService.cltoryionHis conversatnt = awaitt deletedCou      cons try {
> => {
   umberromise<number): PnDays: nentioync (retllback(asns = useCaatioldConvers cleanupOns
  constnversatio old coCleanup]);

  // sticsrefreshStati, tistics
  }, [staor;
    }throw error);
      errilter:',  ftions bye conversaletdeed to r('Failonsole.erro{
      cor) ch (err
    } catunt;etedCo del      return    }
);
  tatistics(it refreshS  awa
      {statistics) 
      if (re loadedhey's if tstatisticsh efre// R    r);
  r(filteFiltensBysatioteConvere.deleyServicnHistoratio conversawaitt = letedCoun const de    try {
    {
  er> =>umb<nr): PromiseonFilteversatiter: Conilnc (fsyeCallback(ausyFilter = sBConversationt deleteconsy filter
   bationserslete conv/ De]);

  /shStatistics, refreisticstat }
  }, [s   error;
  throw     