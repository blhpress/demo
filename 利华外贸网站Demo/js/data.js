(() => {
  'use strict';
  const L = window.LH;
  L.brands = ['Heidelberg','Koenig & Bauer','Komori','manroland','BOBST','Polar'];
  L.purchaseFields = [
    ['production','Production status','生产状态'],
    ['videoInspection','Video inspection','视频验机条件'],
    ['delivery','Estimated delivery','预计交付时间']
  ];
  // Read-only customer preview. Keep it outside the simulated inventory and
  // existing browser saves. The model doubles as the route key, not a stock ID.
  L.showcase = {
    id:'preview-xl75', code:'XL75-6+L', status:'preview', published:true,
    brand:'Heidelberg', model:'XL75-6+L', title:'Heidelberg XL75-6+L', year:2015,
    type:'offset', size:'605 × 750 mm', speed:'18,000 / h', countryOfUse:'Poland',
    images:['assets/xl75-units.jpg','assets/xl75-line.jpg'],
    alts:['Heidelberg XL75-6+L printing units, side view','Heidelberg XL75-6+L, wider view of the press line'],
    configuration:[
      ["Press control & setup", [
        "Prinect Press Center",
        "Autoplate",
        "Heidelberg Register",
        "Heidelberg Preset",
        "Heidelberg Automatic Operation Monitoring",
        "Heidelberg Standard Specifications"
      ]],
      ["Sheet handling & finishing", [
        "Preset Plus Feeder",
        "Preset Plus Delivery",
        "Heidelberg Sidelays",
        "Heidelberg Statistar",
        "Heidelberg Powderstar Powder Spray",
        "Heidelberg Drystar IR Dryer",
        "Anilox Coating Unit with Chambered Doctor Blade"
      ]],
      ["Dampening, cooling & cleaning", [
        "Alcolor with Vario Damping",
        "Technotrans Combistar (CAN) refrig with ink temp control",
        "Programmed roller/blanket/impression cylinder wash via Press Center",
        "Heidelberg Cleanstar",
        "Air Supply Cabinet",
        "Water Supply CAN"
      ]]
    ]
  };
  L.buyerMachines = db => [L.showcase,...db.machines];
  L.seed = function () {
    const site={
      company:'Dongguan Lihua Printing Equipment Co., Ltd.',
      email:'sales@lihua.example',phone:'',whatsapp:'',address:'Dongguan, Guangdong, China',notifyEmail:'inquiries@lihua.example',
      heroTitle:'Used Printing & Finishing Machinery',
      heroText:'Source pre-owned offset presses, postpress equipment and spare parts from Dongguan, China.',
      heroImage:'assets/hero.webp',
      aboutIntro:'Lihua is a printing equipment supplier based in Dongguan, China. We help printers and dealers source used sheetfed presses, finishing machinery and replacement parts.',
      aboutBody:'We start with the job you need to run. Sheet size, colors, coatings and finishing requirements guide the shortlist. Each machine has its own reference, so you can ask about one particular press even when we have more than one of the same model.\n\nBefore arranging a visit, ask our team for the latest counter reading, photos of the units and a list of included equipment. We can discuss inspection options, access at the current site and preparation for transport.\n\nFor parts inquiries, a machine model and a description of the problem are enough to start the conversation. If you know the part number, include it so we can check the fit.',
      aboutImages:['assets/workshop.webp','assets/inspection.webp','assets/workfloor.webp','assets/engineering.webp'],
      partsIntro:'We help identify mechanical and electrical parts for offset presses and finishing equipment. Tell us which machine you use and where the part fits. A part number is helpful, but optional.',
      privacyVersion:'1',privacyDate:'2026-12-16',
      privacy:'This is an offline demonstration. Use fictional contact details only. The example below shows how an inquiry would be handled on the live site.\n\nYour information\nWe ask for your name, email, country or region and requirements. You can also provide a company name, WhatsApp number, machine model or part number. We record the inquiry reference, time and the privacy notice version you accepted.\n\nUse and access\nThe sales team uses these details to review your request and reply about the machinery, parts or services you asked about. Access is limited to authorized sales staff and administrators. Internal notification messages contain the reference and a link to the staff area. We do not use inquiries to sign you up for marketing.\n\nStorage and removal\nThe intended retention period for personal details is 24 months after an inquiry closes. In this demo, records stay in your browser until you reset the demo or clear site data. Anyone with access to this browser can use the simulated staff view.\n\nExternal services\nWhen you open an email, video or messaging link, the provider of that service may process your information under its own terms.\n\nQuestions or corrections\nUse the contact address below to ask about a request, correct a detail or request deletion.'
    };
    const services=[
      ['inspection','Machine Inspection','Tell us which machine interests you and which units you want to check. Ask for current photos, a running test or a site visit. We confirm access with the facility before scheduling.','By arrangement at the machine location','inspection'],
      ['sourcing','Equipment Sourcing','Share your preferred make, model, sheet size and year range. We check the available configurations and discuss possible alternatives with you.','International inquiries','printing'],
      ['preparation','Dismantling & Packing','We plan the disconnection, labeling and packing of each unit with the handling team. Mention access restrictions and your destination port so we can discuss the scope.','Selected sites in China','engineering'],
      ['support','Technical Support','Describe the fault, the affected unit and the work already carried out. We can help identify the next check or discuss whether an on-site visit is possible.','Remote consultation and selected locations by agreement','service']
    ].map(([id,title,description,regions,src])=>({id,title,description,regions,enabled:true,image:'assets/'+src+'.webp'}));
    const rows = [
      ['DEMO-A',0,'XL 106',2016,5,'xl5 xlSide xlUnit',750,1060,68420000,'Straight press with a dedicated coating unit, automatic plate change and extended delivery.\n\nAsk for the latest impression counter and a running sheet sample for your stock.'],
      ['LH-2608',1,'Rapida 106-6 + L',2018,6,'kba kbaSide kba6',740,1060,82700000,'Six printing units with inline coating and extended delivery. A practical format for folding cartons and commercial work.'],
      ['LH-2607',2,'Lithrone GL-640',2018,6,'gl glSide glPanel',720,1030,51260000,'Sheetfed six-color press with a remote ink console. Ask for the roller condition and a recent register test.'],
      ['LH-2606',4,'SP 102 E Evoline',2011,0,'evo evoDetail evoAlt',0,0,null,'Automatic platen die cutter with a stripping section.\n\nMaximum sheet size 720 × 1,020 mm. Rated speed up to 7,500 sheets per hour. Please specify substrate and thickness when requesting tooling details.'],
      ['LH-2605',0,'Speedmaster CD 102-4',2013,4,'sm smBack smSide',720,1020,94320000,'Four-color sheetfed press with automatic wash-up and a central ink control console. Request a current sample from the delivery.'],
      ['LH-2604',0,'Stahlfolder KH 82',2015,0,'fold foldAlt foldMore',0,0,null,'Combination folder with buckle plates and cross-fold knives. Working width up to 820 mm. Confirm the fold pattern and paper weight for your application.'],
      ['LH-2603',3,'ROLAND 707 3B',2009,7,'roland',740,1040,108200000,'Seven-color straight press with a coating unit. Request the included dryer and delivery options.'],
      ['LH-2602',5,'115',2012,0,'polar polarAlt',0,0,null,'Programmable paper guillotine. Cutting width 1,150 mm. Ask about spare blades and the optional side tables before planning the line.'],
      ['LH-2601',0,'CD 102-6 + LX',2010,6,'cd',720,1020,131750000,'Six-color printing line with inline aqueous coating and extended delivery. Suitable for a mix of commercial and carton work.'],
      ['LH-2598',2,'Lithrone L-440',2004,4,'lith lithAlt',720,1030,140800000,'Four-color commercial press with remote-controlled ink keys. Ask for the current blanket and gripper condition.'],
      ['LH-2597',1,'Rapida 106-10',2014,10,'kba10 kbaSide',740,1060,163500000,'Ten printing units with a perfecting device for two-sided jobs. Confirm minimum and maximum stock weight before arranging a test.'],
      ['LH-2596',3,'ROLAND 705 3B + LV',2008,5,'roland5 rolandAlt',740,1040,97100000,'Five units with inline varnishing. Ask about available coating rollers and delivery extension.'],
      ['LH-2595',0,'Stahlfolder TH 82','Unknown',0,'foldTH',0,0,null,'Parallel buckle folder with an 820 mm working width. Confirm the number of plates and feeder type with the team.'],
      ['LH-2594',0,'CD 102-4 + LX',2007,4,'smLX',720,1020,171840000,'Four-color line with coating unit. Delivery access and the removal date are subject to a site check.'],
      ['LH-2593',4,'SP 102 E II',2002,0,'bobst bobstRear',0,0,null,'Sheetfed die cutter with a stripping station. Maximum format 720 × 1,020 mm. Ask about the chase, cutting plates and accessories.'],
      ['DEMO-B',0,'XL 106',2019,6,'xl8 xlRear xlEnd',750,1060,40620000,'Six printing units with coating and automatic plate changing. A prior buyer has this press on hold. Join the waitlist for this machine if the reservation is released.','reserved'],
      ['LH-2591',3,'ROLAND 704',2003,4,'roland4',740,1040,127000000,'Four-color sheetfed press with a remote ink console. A running test is subject to the current reservation.','reserved'],
      ['DEMO-C',0,'XL 106',2015,6,'xl6 xlEnd',750,1060,112400000,'Six-color press with coating. This unit has been sold. Its configuration remains here as a reference for a similar machine.','sold']
    ];
    const machines=rows.map(([code,b,model,year,colors,photos,w,h,count,description,status='available'],i)=>{
      const brand=L.brands[b],dt=new Date(Date.UTC(2026,11,14-i,6,10)).toISOString();
      return {id:'stock-'+i,code,brand,model,title:brand+' '+model,type:colors?'offset':'postpress',status,year,colors:colors||null,width:w||null,length:h||null,impressions:count,
        perfecting:colors?colors===10:null,coating:colors?(/\+|707|XL 106/.test(model)):null,uv:colors?(i===1?true:null):null,
        country:'China',description,published:true,publishedAt:dt,updatedAt:dt,updatedBy:'陈悦',images:photos.split(' ').map(name=>'assets/'+name+'.webp'),video:i===0?'https://www.youtube.com/watch?v=YhSYQb3DWNM':''}
    });
    // Illustrative only. Real listings omit any unconfirmed conditions.
    Object.assign(machines.find(m=>m.code==='DEMO-A'),{
      production:'In production',videoInspection:'By appointment',delivery:'To be agreed'
    });
    const users=[['u1','林宁','admin'],['u2','陈悦','editor'],['u3','王晨','sales'],['u4','刘静','sales']].map(([id,name,role])=>({id,name,role,email:id+'@lihua.example',enabled:true}));
    const inquiries = [
      ['A9K2HR3L','machine','quote',0,'Lea Wong','Malaysia','Please confirm the coating configuration and whether a trial run is possible.','new','','sent'],
      ['NR3FY2S4','machine','waitlist',15,'Ana Costa','Brazil','Let me know if this reservation is released.','new','u3','failed'],
      ['K87YDT9R','parts','parts',null,'Sami Malik','United Arab Emirates','I need two sets of gripper pads for the delivery unit.','following','u3','sent'],
      ['VH8HB261','find','similar',17,'Arthur Bell','Australia','Looking for another six-color machine with inline coating.','closed','u3','sent']
    ].map(([key,type,intent,index,name,country,message,stage,owner,notice],i)=>{
      const m=machines[index],createdAt='2026-12-'+(15-i)+'T06:12:00.000Z';
      return {id:'LH-202612'+(15-i)+'-'+key,type,intent,code:m?.code||'',snapshot:m?{brand:m.brand,model:m.model,code:m.code,status:m.status,id:m.id}:null,name,email:'demo'+i+'@example.com',country,company:'',whatsapp:'',partModel:type==='parts'?'Heidelberg CD 102':'',partNumber:type==='parts'?'001-D':'' ,message,consentAt:createdAt,privacyVersion:'1',createdAt,owner,stage,notice,history:[]}
    });
    return {site,services,machines,featured:machines.slice(0,6).map(m=>m.code),users,logs:[],inquiries,demo:{loadFail:false,writeFail:false,notifyFail:false}};
  };
})();
