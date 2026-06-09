// src/screens/JoinLetterGrid.js
import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, SafeAreaView,
  ImageBackground, FlatList, Dimensions, Alert,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-sound'; // ✅ ADDED

Sound.setCategory('Playback'); // ✅ ADDED

const { width } = Dimensions.get('window');
const COLS = 6;
const CARD_SIZE = (width - 50 - (COLS - 1) * 8) / COLS;

const API_BASE = 'http://192.168.100.97:8000/api';

const URDU_LETTERS = [
  'ء', 'ا', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ',
  'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ',
  'ف', 'ق', 'ل', 'م', 'ن', 'و', 'ٹ', 'پ', 'چ', 'ڈ',
  'ڑ', 'ژ', 'ک', 'گ', 'ں', 'ھ', 'ہ', 'ی', 'ے'
];

// ✅ All combinations are valid (compact Set)
const VALID_SET = new Set([
  'ءء','ءا','ءب','ءت','ءث','ءج','ءح','ءخ','ءد','ءذ','ءر','ءز','ءس','ءش','ءص','ءض','ءط','ءظ','ءع','ءغ','ءف','ءق','ءل','ءم','ءن','ءو','ءٹ','ءپ','ءچ','ءڈ','ءڑ','ءژ','ءک','ءگ','ءں','ءھ','ءہ','ءی','ءے',
  'اء','اا','اب','ات','اث','اج','اح','اخ','اد','اذ','ار','از','اس','اش','اص','اض','اط','اظ','اع','اغ','اف','اق','ال','ام','ان','او','اٹ','اپ','اچ','اڈ','اڑ','اژ','اک','اگ','اں','اھ','اہ','ای','اے',
  'بء','با','بب','بت','بث','بج','بح','بخ','بد','بذ','بر','بز','بس','بش','بص','بض','بط','بظ','بع','بغ','بف','بق','بل','بم','بن','بو','بٹ','بپ','بچ','بڈ','بڑ','بژ','بک','بگ','بں','بھ','بہ','بی','بے',
  'تء','تا','تب','تت','تث','تج','تح','تخ','تد','تذ','تر','تز','تس','تش','تص','تض','تط','تظ','تع','تغ','تف','تق','تل','تم','تن','تو','تٹ','تپ','تچ','تڈ','تڑ','تژ','تک','تگ','تں','تھ','تہ','تی','تے',
  'ثء','ثا','ثب','ثت','ثث','ثج','ثح','ثخ','ثد','ثذ','ثر','ثز','ثس','ثش','ثص','ثض','ثط','ثظ','ثع','ثغ','ثف','ثق','ثل','ثم','ثن','ثو','ثٹ','ثپ','ثچ','ثڈ','ثڑ','ثژ','ثک','ثگ','ثں','ثھ','ثہ','ثی','ثے',
  'جء','جا','جب','جت','جث','جج','جح','جخ','جد','جذ','جر','جز','جس','جش','جص','جض','جط','جظ','جع','جغ','جف','جق','جل','جم','جن','جو','جٹ','جپ','جچ','جڈ','جڑ','جژ','جک','جگ','جں','جھ','جہ','جی','جے',
  'حء','حا','حب','حت','حث','حج','حح','حخ','حد','حذ','حر','حز','حس','حش','حص','حض','حط','حظ','حع','حغ','حف','حق','حل','حم','حن','حو','حٹ','حپ','حچ','حڈ','حڑ','حژ','حک','حگ','حں','حھ','حہ','حی','حے',
  'خء','خا','خب','خت','خث','خج','خح','خخ','خد','خذ','خر','خز','خس','خش','خص','خض','خط','خظ','خع','خغ','خف','خق','خل','خم','خن','خو','خٹ','خپ','خچ','خڈ','خڑ','خژ','خک','خگ','خں','خھ','خہ','خی','خے',
  'دء','دا','دب','دت','دث','دج','دح','دخ','دد','دذ','در','دز','دس','دش','دص','دض','دط','دظ','دع','دغ','دف','دق','دل','دم','دن','دو','دٹ','دپ','دچ','دڈ','دڑ','دژ','دک','دگ','دں','دھ','دہ','دی','دے',
  'ذء','ذا','ذب','ذت','ذث','ذج','ذح','ذخ','ذد','ذذ','ذر','ذز','ذس','ذش','ذص','ذض','ذط','ذظ','ذع','ذغ','ذف','ذق','ذل','ذم','ذن','ذو','ذٹ','ذپ','ذچ','ذڈ','ذڑ','ذژ','ذک','ذگ','ذں','ذھ','ذہ','ذی','ذے',
  'رء','را','رب','رت','رث','رج','رح','رخ','رد','رذ','رر','رز','رس','رش','رص','رض','رط','رظ','رع','رغ','رف','رق','رل','رم','رن','رو','رٹ','رپ','رچ','رڈ','رڑ','رژ','رک','رگ','رں','رھ','رہ','ری','رے',
  'زء','زا','زب','زت','زث','زج','زح','زخ','زد','زذ','زر','زز','زس','زش','زص','زض','زط','زظ','زع','زغ','زف','زق','زل','زم','زن','زو','زٹ','زپ','زچ','زڈ','زڑ','زژ','زک','زگ','زں','زھ','زہ','زی','زے',
  'سء','سا','سب','ست','سث','سج','سح','سخ','سد','سذ','سر','سز','سس','سش','سص','سض','سط','سظ','سع','سغ','سف','سق','سل','سم','سن','سو','سٹ','سپ','سچ','سڈ','سڑ','سژ','سک','سگ','سں','سھ','سہ','سی','سے',
  'شء','شا','شب','شت','شث','شج','شح','شخ','شد','شذ','شر','شز','شس','شش','شص','شض','شط','شظ','شع','شغ','شف','شق','شل','شم','شن','شو','شٹ','شپ','شچ','شڈ','شڑ','شژ','شک','شگ','شں','شھ','شہ','شی','شے',
  'صء','صا','صب','صت','صث','صج','صح','صخ','صد','صذ','صر','صز','صس','صش','صص','صض','صط','صظ','صع','صغ','صف','صق','صل','صم','صن','صو','صٹ','صپ','صچ','صڈ','صڑ','صژ','صک','صگ','صں','صھ','صہ','صی','صے',
  'ضء','ضا','ضب','ضت','ضث','ضج','ضح','ضخ','ضد','ضذ','ضر','ضز','ضس','ضش','ضص','ضض','ضط','ضظ','ضع','ضغ','ضف','ضق','ضل','ضم','ضن','ضو','ضٹ','ضپ','ضچ','ضڈ','ضڑ','ضژ','ضک','ضگ','ضں','ضھ','ضہ','ضی','ضے',
  'طء','طا','طب','طت','طث','طج','طح','طخ','طد','طذ','طر','طز','طس','طش','طص','طض','طط','طظ','طع','طغ','طف','طق','طل','طم','طن','طو','طٹ','طپ','طچ','طڈ','طڑ','طژ','طک','طگ','طں','طھ','طہ','طی','طے',
  'ظء','ظا','ظب','ظت','ظث','ظج','ظح','ظخ','ظد','ظذ','ظر','ظز','ظس','ظش','ظص','ظض','ظط','ظظ','ظع','ظغ','ظف','ظق','ظل','ظم','ظن','ظو','ظٹ','ظپ','ظچ','ظڈ','ظڑ','ظژ','ظک','ظگ','ظں','ظھ','ظہ','ظی','ظے',
  'عء','عا','عب','عت','عث','عج','عح','عخ','عد','عذ','عر','عز','عس','عش','عص','عض','عط','عظ','عع','عغ','عف','عق','عل','عم','عن','عو','عٹ','عپ','عچ','عڈ','عڑ','عژ','عک','عگ','عں','عھ','عہ','عی','عے',
  'غء','غا','غب','غت','غث','غج','غح','غخ','غد','غذ','غر','غز','غس','غش','غص','غض','غط','غظ','غع','غغ','غف','غق','غل','غم','غن','غو','غٹ','غپ','غچ','غڈ','غڑ','غژ','غک','غگ','غں','غھ','غہ','غی','غے',
  'فء','فا','فب','فت','فث','فج','فح','فخ','فد','فذ','فر','فز','فس','فش','فص','فض','فط','فظ','فع','فغ','فف','فق','فل','فم','فن','فو','فٹ','فپ','فچ','فڈ','فڑ','فژ','فک','فگ','فں','فھ','فہ','فی','فے',
  'قء','قا','قب','قت','قث','قج','قح','قخ','قد','قذ','قر','قز','قس','قش','قص','قض','قط','قظ','قع','قغ','قف','قق','قل','قم','قن','قو','قٹ','قپ','قچ','قڈ','قڑ','قژ','قک','قگ','قں','قھ','قہ','قی','قے',
  'لء','لا','لب','لت','لث','لج','لح','لخ','لد','لذ','لر','لز','لس','لش','لص','لض','لط','لظ','لع','لغ','لف','لق','لل','لم','لن','لو','لٹ','لپ','لچ','لڈ','لڑ','لژ','لک','لگ','لں','لھ','لہ','لی','لے',
  'مء','ما','مب','مت','مث','مج','مح','مخ','مد','مذ','مر','مز','مس','مش','مص','مض','مط','مظ','مع','مغ','مف','مق','مل','مم','من','مو','مٹ','مپ','مچ','مڈ','مڑ','مژ','مک','مگ','مں','مھ','مہ','می','مے',
  'نء','نا','نب','نت','نث','نج','نح','نخ','ند','نذ','نر','نز','نس','نش','نص','نض','نط','نظ','نع','نغ','نف','نق','نل','نم','نن','نو','نٹ','نپ','نچ','نڈ','نڑ','نژ','نک','نگ','نں','نھ','نہ','نی','نے',
  'وء','وا','وب','وت','وث','وج','وح','وخ','ود','وذ','ور','وز','وس','وش','وص','وض','وط','وظ','وع','وغ','وف','وق','ول','وم','ون','وو','وٹ','وپ','وچ','وڈ','وڑ','وژ','وک','وگ','وں','وھ','وہ','وی','وے',
  'ٹء','ٹا','ٹب','ٹت','ٹث','ٹج','ٹح','ٹخ','ٹد','ٹذ','ٹر','ٹز','ٹس','ٹش','ٹص','ٹض','ٹط','ٹظ','ٹع','ٹغ','ٹف','ٹق','ٹل','ٹم','ٹن','ٹو','ٹٹ','ٹپ','ٹچ','ٹڈ','ٹڑ','ٹژ','ٹک','ٹگ','ٹں','ٹھ','ٹہ','ٹی','ٹے',
  'پء','پا','پب','پت','پث','پج','پح','پخ','پد','پذ','پر','پز','پس','پش','پص','پض','پط','پظ','پع','پغ','پف','پق','پل','پم','پن','پو','پٹ','پپ','پچ','پڈ','پڑ','پژ','پک','پگ','پں','پھ','پہ','پی','پے',
  'چء','چا','چب','چت','چث','چج','چح','چخ','چد','چذ','چر','چز','چس','چش','چص','چض','چط','چظ','چع','چغ','چف','چق','چل','چم','چن','چو','چٹ','چپ','چچ','چڈ','چڑ','چژ','چک','چگ','چں','چھ','چہ','چی','چے',
  'ڈء','ڈا','ڈب','ڈت','ڈث','ڈج','ڈح','ڈخ','ڈد','ڈذ','ڈر','ڈز','ڈس','ڈش','ڈص','ڈض','ڈط','ڈظ','ڈع','ڈغ','ڈف','ڈق','ڈل','ڈم','ڈن','ڈو','ڈٹ','ڈپ','ڈچ','ڈڈ','ڈڑ','ڈژ','ڈک','ڈگ','ڈں','ڈھ','ڈہ','ڈی','ڈے',
  'ڑء','ڑا','ڑب','ڑت','ڑث','ڑج','ڑح','ڑخ','ڑد','ڑذ','ڑر','ڑز','ڑس','ڑش','ڑص','ڑض','ڑط','ڑظ','ڑع','ڑغ','ڑف','ڑق','ڑل','ڑم','ڑن','ڑو','ڑٹ','ڑپ','ڑچ','ڑڈ','ڑڑ','ڑژ','ڑک','ڑگ','ڑں','ڑھ','ڑہ','ڑی','ڑے',
  'ژء','ژا','ژب','ژت','ژث','ژج','ژح','ژخ','ژد','ژذ','ژر','ژز','ژس','ژش','ژص','ژض','ژط','ژظ','ژع','ژغ','ژف','ژق','ژل','ژم','ژن','ژو','ژٹ','ژپ','ژچ','ژڈ','ژڑ','ژژ','ژک','ژگ','ژں','ژھ','ژہ','ژی','ژے',
  'کء','کا','کب','کت','کث','کج','کح','کخ','کد','کذ','کر','کز','کس','کش','کص','کض','کط','کظ','کع','کغ','کف','کق','کل','کم','کن','کو','کٹ','کپ','کچ','کڈ','کڑ','کژ','کک','کگ','کں','کھ','کہ','کی','کے',
  'گء','گا','گب','گت','گث','گج','گح','گخ','گد','گذ','گر','گز','گس','گش','گص','گض','گط','گظ','گع','گغ','گف','گق','گل','گم','گن','گو','گٹ','گپ','گچ','گڈ','گڑ','گژ','گک','گگ','گں','گھ','گہ','گی','گے',
  'ںء','ںا','ںب','ںت','ںث','ںج','ںح','ںخ','ںد','ںذ','ںر','ںز','ںس','ںش','ںص','ںض','ںط','ںظ','ںع','ںغ','ںف','ںق','ںل','ںم','ںن','ںو','ںٹ','ںپ','ںچ','ںڈ','ںڑ','ںژ','ںک','ںگ','ںں','ںھ','ںہ','ںی','ںے',
  'ھء','ھا','ھب','ھت','ھث','ھج','ھح','ھخ','ھد','ھذ','ھر','ھز','ھس','ھش','ھص','ھض','ھط','ھظ','ھع','ھغ','ھف','ھق','ھل','ھم','ھن','ھو','ھٹ','ھپ','ھچ','ھڈ','ھڑ','ھژ','ھک','ھگ','ھں','ھھ','ھہ','ھی','ھے',
  'ہء','ہا','ہب','ہت','ہث','ہج','ہح','ہخ','ہد','ہذ','ہر','ہز','ہس','ہش','ہص','ہض','ہط','ہظ','ہع','ہغ','ہف','ہق','ہل','ہم','ہن','ہو','ہٹ','ہپ','ہچ','ہڈ','ہڑ','ہژ','ہک','ہگ','ہں','ہھ','ہہ','ہی','ہے',
  'یء','یا','یب','یت','یث','یج','یح','یخ','ید','یذ','یر','یز','یس','یش','یص','یض','یط','یظ','یع','یغ','یف','یق','یل','یم','ین','یو','یٹ','یپ','یچ','یڈ','یڑ','یژ','یک','یگ','یں','یھ','یہ','یی','یے',
  'ےء','ےا','ےب','ےت','ےث','ےج','ےح','ےخ','ےد','ےذ','ےر','ےز','ےس','ےش','ےص','ےض','ےط','ےظ','ےع','ےغ','ےف','ےق','ےل','ےم','ےن','ےو','ےٹ','ےپ','ےچ','ےڈ','ےڑ','ےژ','ےک','ےگ','ےں','ےھ','ےہ','ےی','ےے',
]);

// ✅ Middle joining letter words
const MIDDLE_WORDS = [
  { id: 'middle_1', letter: 'ء', word: 'جزء' },
  { id: 'middle_2', letter: 'ا', word: 'جانا' },
  { id: 'middle_3', letter: 'ب', word: 'ابا' },
  { id: 'middle_4', letter: 'ت', word: 'بات' },
  { id: 'middle_5', letter: 'ث', word: 'مثل' },
  { id: 'middle_6', letter: 'ج', word: 'بجا' },
  { id: 'middle_7', letter: 'ح', word: 'محل' },
  { id: 'middle_8', letter: 'خ', word: 'خبر' },
  { id: 'middle_9', letter: 'د', word: 'بدل' },
  { id: 'middle_10', letter: 'ذ', word: 'مذہب' },
  { id: 'middle_11', letter: 'ر', word: 'گھر' },
  { id: 'middle_12', letter: 'ز', word: 'نماز' },
  { id: 'middle_13', letter: 'س', word: 'مسجد' },
  { id: 'middle_14', letter: 'ش', word: 'خوش' },
  { id: 'middle_15', letter: 'ص', word: 'قصہ' },
  { id: 'middle_16', letter: 'ض', word: 'مرض' },
  { id: 'middle_17', letter: 'ط', word: 'پتلا' },
  { id: 'middle_18', letter: 'ظ', word: 'حفظ' },
  { id: 'middle_19', letter: 'ع', word: 'دعا' },
  { id: 'middle_20', letter: 'غ', word: 'باغی' },
  { id: 'middle_21', letter: 'ف', word: 'سفر' },
  { id: 'middle_22', letter: 'ق', word: 'عقل' },
  { id: 'middle_23', letter: 'ل', word: 'ملال' },
  { id: 'middle_24', letter: 'م', word: 'کمر' },
  { id: 'middle_25', letter: 'ن', word: 'اناج' },
  { id: 'middle_26', letter: 'و', word: 'ہوا' },
  { id: 'middle_27', letter: 'ٹ', word: 'بیٹا' },
  { id: 'middle_28', letter: 'پ', word: 'اپنا' },
  { id: 'middle_29', letter: 'چ', word: 'بچہ' },
  { id: 'middle_30', letter: 'ڈ', word: 'اڈہ' },
  { id: 'middle_31', letter: 'ڑ', word: 'پہاڑی' },
  { id: 'middle_32', letter: 'ژ', word: 'مژدہ' },
  { id: 'middle_33', letter: 'ک', word: 'مکان' },
  { id: 'middle_34', letter: 'گ', word: 'جگہ' },
  { id: 'middle_35', letter: 'ہ', word: 'کہا' },
  { id: 'middle_36', letter: 'ی', word: 'خیال' },
  { id: 'middle_37', letter: 'ے', word: 'میلہ' },
];

const JOINING_CATEGORIES = [
  { id: 'atStart', title: 'ابتدائ', subtitle: '(حرف کے شروع میں)', emoji: '🔜' },
  { id: 'atMiddle', title: 'درمیانی', subtitle: '(حرف کے بیچ میں)', emoji: '📝' },
  { id: 'atEnd', title: 'اختتامی', subtitle: '(حرف کے آخر میں)', emoji: '🔚' },
];

// ✅ LETTER VOICE MAP - for first/second letter selection
const LETTER_VOICE_MAP = {
  'ا': 'alif.mp3',
  'ب': 'be.mp3',
  'پ': 'pe.mp3',
  'ت': 'te.mp3',
  'ٹ': 'tte.mp3',
  'ث': 'se.mp3',
  'ج': 'jeem.mp3',
  'چ': 'che.mp3',
  'ح': 'ha_mohal.mp3',
  'خ': 'khe.mp3',
  'د': 'daal.mp3',
  'ڈ': 'ddaal.mp3',
  'ذ': 'zaal.mp3',
  'ر': 're.mp3',
  'ڑ': 'rre.mp3',
  'ز': 'ze.mp3',
  'ژ': 'zhe.mp3',
  'س': 'seen.mp3',
  'ش': 'sheen.mp3',
  'ص': 'suaad.mp3',
  'ض': 'zuaad.mp3',
  'ط': 'toay.mp3',
  'ظ': 'zoay.mp3',
  'ع': 'ain.mp3',
  'غ': 'ghain.mp3',
  'ف': 'fe.mp3',
  'ق': 'qaaf.mp3',
  'ک': 'kaaf.mp3',
  'گ': 'gaaf.mp3',
  'ل': 'laam.mp3',
  'م': 'meem.mp3',
  'ن': 'noon.mp3',
  'و': 'wao.mp3',
  'ہ': 'he_gol.mp3',
  'ھ': 'he_do_chashmi.mp3',
  'ء': 'hamza.mp3',
  'ی': 'ye_bari.mp3',
  'ے': 'ye_bari.mp3',
  'ں': 'noon_ghunna.mp3',
};

// ✅ MIDDLE WORD AUDIO MAP - specific word audios
const MIDDLE_WORD_AUDIO_MAP = {
  'ء': 'hamza_juz.mp3',        // جزء
  'ا': 'jana.mp3',             // جانا
  'ب': 'abba.mp3',             // ابا
  'ت': 'baat.mp3',             // بات
  'ث': 'se_misal.mp3',         // مثل
  'ج': 'jeem_baja.mp3',        // بجا
  'ح': 'ha_mohal.mp3',         // محل
  'خ': 'khe_khabar.mp3',       // خبر
  'د': 'daal_badal.mp3',       // بدل
  'ذ': 'zaal_mazhab.mp3',      // مذہب
  'ر': 're_ghar.mp3',          // گھر
  'ز': 'ze_namaz.mp3',         // نماز
  'س': 'seen_masjid.mp3',      // مسجد
  'ش': 'sheen_khush.mp3',      // خوش
  'ص': 'saad_qissa.mp3',       // قصہ
  'ض': 'zaad_marz.mp3',        // مرض
  'ط': 'toay_patla.mp3',       // پتلا
  'ظ': 'zoay_hifz.mp3',        // حفظ
  'ع': 'ain_dua.mp3',          // دعا
  'غ': 'ghain_baghi.mp3',      // باغی
  'ف': 'fe_safar.mp3',         // سفر
  'ق': 'qaaf_aqal.mp3',        // عقل
  'ل': 'laam_malal.mp3',       // ملال
  'م': 'meem_kamar.mp3',       // کمر
  'ن': 'noon_anaaj.mp3',       // اناج
  'و': 'wao_hawa.mp3',         // ہوا
  'ٹ': 'te_inverted_beta.mp3', // بیٹا
  'پ': 'apna.mp3',             // اپنا
  'چ': 'che_bacha.mp3',        // بچہ
  'ڈ': 'adda.mp3',             // اڈہ
  'ڑ': 're_inverted_pahari.mp3', // پہاڑی
  'ژ': 'zhe_muzhda.mp3',       // مژدہ
  'ک': 'kaaf_makaan.mp3',      // مکان
  'گ': 'gaaf_jagah.mp3',       // جگہ
  'ہ': 'he_do_chashmi_kaha.mp3', // کہا
  'ی': 'ye_khayal.mp3',        // خیال
  'ے': 'mela.mp3',             // میلہ
};

// ✅ CATEGORY AUDIO MAP
const CATEGORY_AUDIO_MAP = {
  'atStart': 'shuru_mein.mp3',      // ابتدائی
  'atMiddle': 'beech_mein.mp3',     // درمیانی
  'atEnd': 'akhir_mein.mp3',        // اختتامی
};

const soundCache = {};

// Preload all audios
const preloadAllAudios = () => {
  const allAudios = [
    ...Object.values(LETTER_VOICE_MAP),
    ...Object.values(MIDDLE_WORD_AUDIO_MAP),
    ...Object.values(CATEGORY_AUDIO_MAP),
  ];
  
  // Remove duplicates
  const uniqueAudios = [...new Set(allAudios)];
  
  uniqueAudios.forEach((filename) => {
    if (soundCache[filename]) return;
    const sound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load:', filename);
        return;
      }
      soundCache[filename] = sound;
    });
  });
};

// Play audio function
const playAudio = (filename) => {
  if (!filename) return;
  const sound = soundCache[filename];
  if (!sound) {
    console.log('Sound not cached:', filename);
    // Try to load on demand
    const newSound = new Sound(filename, Sound.MAIN_BUNDLE, (error) => {
      if (error) return;
      soundCache[filename] = newSound;
      newSound.play();
    });
    return;
  }
  sound.stop(() => {
    sound.setCurrentTime(0);
    sound.play((success) => {
      if (!success) {
        sound.reset();
        sound.play();
      }
    });
  });
};

export default function JoinLetterGrid({ navigation, route }) {
  const { lessonId, learnerId, learnerName, userName } = route?.params || {};

  const [step, setStep] = useState('category');
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [firstLetter, setFirstLetter] = useState(null);
  const [secondLetter, setSecondLetter] = useState(null);

  // ✅ Progress for lock system (works for ALL categories)
  const [exercises, setExercises] = useState([]);
  const [progressMap, setProgressMap] = useState({});

  // ✅ Preload audio on mount
  useEffect(() => {
    preloadAllAudios();
    return () => {
      Object.values(soundCache).forEach(sound => {
        try { sound.release(); } catch (e) {}
      });
    };
  }, []);

  // Generate exercises when category changes
  useEffect(() => {
    if (selectedCategory === 'atMiddle') {
      setExercises(MIDDLE_WORDS);
    } else if (selectedCategory === 'atStart' || selectedCategory === 'atEnd') {
      setExercises([]);
    }
  }, [selectedCategory]);

  // Fetch progress
  useEffect(() => {
    if (learnerId) fetchProgress();
  }, [learnerId]);

  const fetchProgress = async () => {
    try {
      const token = await AsyncStorage.getItem('token');
      const res = await fetch(`${API_BASE}/progress/?learner_id=${learnerId}`, {
        headers: { Authorization: `Token ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const map = {};
      data.forEach(p => { map[p.exercise] = { attempts_count: p.attempts_count, completed: p.completed }; });
      setProgressMap(map);
    } catch (err) { /* silent */ }
  };

  // ✅ Lock system (used by middle grid)
  const isUnlocked = useCallback((index) => {
    if (index === 0) return true;
    const prev = exercises[index - 1];
    if (!prev) return false;
    const pp = progressMap[prev.id];
    if (!pp) return false;
    return pp.attempts_count >= 3 || pp.completed === true;
  }, [exercises, progressMap]);

  // Validation
  const isValidCombination = (first, second) => VALID_SET.has(`${first}${second}`);

  // Handlers
  const handleCategorySelect = (catId) => {
    // ✅ Play category audio
    playAudio(CATEGORY_AUDIO_MAP[catId]);
    setSelectedCategory(catId);
    if (catId === 'atMiddle') {
      setStep('middle');
    } else {
      setStep('first');
    }
  };

  const handleFirstLetterSelect = (letter) => {
    // ✅ Play letter voice
    playAudio(LETTER_VOICE_MAP[letter]);
    setFirstLetter(letter);
    setStep('second');
  };

  const handleSecondLetterSelect = (letter) => {
    if (isValidCombination(firstLetter, letter)) {
      // ✅ Play second letter voice
      playAudio(LETTER_VOICE_MAP[letter]);
      
      // Small delay for audio before navigation
      setTimeout(() => {
        navigation.navigate('JoinLetterTracing', {
          letter: `${firstLetter}${letter}`,
          firstLetter, secondLetter: letter,
          category: selectedCategory,
          lessonId, learnerId,
          learnerName: learnerName || userName,
          exerciseId: `join_${selectedCategory}_${firstLetter}${letter}`,
        });
      }, 600);
    } else {
      Alert.alert('غلط جوڑ', `"${firstLetter}${letter}" کا جوڑ موجود نہیں`, [{ text: 'ٹھیک ہے' }]);
    }
  };

  const handleMiddleWordPress = (item, index) => {
    if (!isUnlocked(index)) return;
    
    // ✅ Play middle word audio
    playAudio(MIDDLE_WORD_AUDIO_MAP[item.letter]);
    
    // Delay for audio before navigation
    setTimeout(() => {
      navigation.navigate('JoinLetterTracing', {
        letter: item.word,
        firstLetter: item.letter,
        category: 'atMiddle',
        wordIndex: index + 1,
        lessonId, learnerId,
        learnerName: learnerName || userName,
        exerciseId: item.id,
      });
    }, 800);
  };

  const resetToCategory = () => {
    setSelectedCategory(null); setFirstLetter(null); setSecondLetter(null); setStep('category');
  };

  const goBackToFirst = () => { setSecondLetter(null); setStep('first'); };

  // ═══════════════════════════════════════════════
  // CATEGORY SELECTION
  // ═══════════════════════════════════════════════
  if (step === 'category') {
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
              <Text style={styles.backText}>← واپس</Text>
            </TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>ملے ہوئے حروف</Text>
              <Text style={styles.headerSubtitle}>{learnerName || userName || 'مہمان'}</Text>
            </View>
            <View style={{ width: 70 }} />
          </View>
          <View style={styles.categoryContainer}>
            <Text style={styles.categoryTitle}>پوزیشن منتخب کریں</Text>
            {JOINING_CATEGORIES.map((cat) => (
              <TouchableOpacity key={cat.id} style={styles.categoryCard} onPress={() => handleCategorySelect(cat.id)}>
                <Text style={styles.categoryEmoji}>{cat.emoji}</Text>
                <Text style={styles.categoryName}>{cat.title}</Text>
                <Text style={styles.categorySubtitle}>{cat.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </ImageBackground>
      </SafeAreaView>
    );
  }

  // ═══════════════════════════════════════════════
  // FIRST LETTER (atStart/atEnd)
  // ═══════════════════════════════════════════════
  if (step === 'first') {
    const title = selectedCategory === 'atEnd' ? 'پہلا حرف (جو آخر میں آئے گا)' : 'پہلا حرف (جو شروع میں آئے گا)';
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={resetToCategory}><Text style={styles.backText}>← واپس</Text></TouchableOpacity>
            <View style={styles.headerCenter}><Text style={styles.headerTitle}>{title}</Text></View>
            <View style={{ width: 70 }} />
          </View>
          <FlatList data={URDU_LETTERS} numColumns={COLS} contentContainerStyle={styles.gridContainer}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.letterTile} onPress={() => handleFirstLetterSelect(item)}>
                <Text style={styles.letterText}>{item}</Text>
              </TouchableOpacity>
            )}
            keyExtractor={(item) => item}
          />
        </ImageBackground>
      </SafeAreaView>
    );
  }

  // ═══════════════════════════════════════════════
  // SECOND LETTER (atStart/atEnd)
  // ═══════════════════════════════════════════════
  if (step === 'second') {
    const title = selectedCategory === 'atEnd' ? `"${firstLetter}" سے پہلے؟` : `"${firstLetter}" کے بعد؟`;
    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={goBackToFirst}><Text style={styles.backText}>← واپس</Text></TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>{title}</Text>
              <View style={styles.selectedLetterBox}><Text style={styles.selectedLetterLarge}>{firstLetter}</Text></View>
            </View>
            <View style={{ width: 70 }} />
          </View>
          <FlatList data={URDU_LETTERS} numColumns={COLS} contentContainerStyle={styles.gridContainer}
            renderItem={({ item }) => {
              const combined = selectedCategory === 'atEnd' ? `${item}${firstLetter}` : `${firstLetter}${item}`;
              const valid = isValidCombination(selectedCategory === 'atEnd' ? item : firstLetter, selectedCategory === 'atEnd' ? firstLetter : item);
              return (
                <TouchableOpacity style={[styles.letterTile, !valid && styles.invalidLetterTile]} onPress={() => handleSecondLetterSelect(item)} activeOpacity={valid ? 0.7 : 1}>
                  <Text style={[styles.letterText, !valid && styles.invalidLetterText]}>{item}</Text>
                  <Text style={[styles.combinedPreview, !valid && styles.invalidCombinedPreview]}>{combined}</Text>
                  {!valid && <Text style={styles.notAvailable}>✕</Text>}
                </TouchableOpacity>
              );
            }}
            keyExtractor={(item) => item}
          />
        </ImageBackground>
      </SafeAreaView>
    );
  }

  // ═══════════════════════════════════════════════
  // MIDDLE GRID (with lock/progress system)
  // ═══════════════════════════════════════════════
  if (step === 'middle') {
    const completedCount = MIDDLE_WORDS.filter(w => progressMap[w.id]?.completed).length;
    const totalWords = MIDDLE_WORDS.length;

    return (
      <SafeAreaView style={styles.container}>
        <ImageBackground source={require('../assets/image/image.png')} style={styles.bgImage} resizeMode="cover">
          <View style={styles.header}>
            <TouchableOpacity style={styles.backBtn} onPress={resetToCategory}><Text style={styles.backText}>← واپس</Text></TouchableOpacity>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>درمیانی جڑے حروف</Text>
              <Text style={styles.headerSubtitle}>{learnerName || userName || 'مہمان'}</Text>
            </View>
            <View style={styles.headerRight}><Text style={styles.progressText}>{completedCount}/{totalWords}</Text></View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressBarWrap}>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${totalWords > 0 ? (completedCount / totalWords) * 100 : 0}%` }]} />
            </View>
            <Text style={styles.progressBarText}>{completedCount}/{totalWords} مکمل</Text>
          </View>

          {/* Legend */}
          <View style={styles.legend}>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#22c55e' }]} /><Text style={styles.legendText}>مکمل</Text></View>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#f59e0b' }]} /><Text style={styles.legendText}>جاری</Text></View>
            <View style={styles.legendItem}><View style={[styles.legendDot, { backgroundColor: '#94a3b8' }]} /><Text style={styles.legendText}>مقفل</Text></View>
          </View>

          <FlatList data={MIDDLE_WORDS} numColumns={COLS} contentContainerStyle={styles.gridContainer}
            renderItem={({ item, index }) => {
              const unlocked = isUnlocked(index);
              const prog = progressMap[item.id];
              const completed = prog?.completed || false;
              const attempts = prog?.attempts_count || 0;
              return (
                <TouchableOpacity
                  style={[styles.tile, !unlocked && styles.tileLocked, unlocked && styles.tileUnlocked]}
                  onPress={() => handleMiddleWordPress(item, index)} disabled={!unlocked} activeOpacity={unlocked ? 0.7 : 1}
                >
                  <Text style={styles.middleLetterBadge}>{item.letter}</Text>
                  <Text style={[styles.tileName, !unlocked && styles.tileNameLocked]}>{item.word}</Text>
                  {completed && <View style={styles.completedBadge}><Text style={styles.completedText}>✓</Text></View>}
                  {!completed && unlocked && attempts > 0 && <View style={styles.attemptsBadge}><Text style={styles.attemptsText}>{attempts}/3</Text></View>}
                  {!unlocked && <View style={styles.lockOverlay}><Text style={styles.lockIcon}>🔒</Text></View>}
                </TouchableOpacity>
              );
            }}
            keyExtractor={(item) => item.id}
          />
        </ImageBackground>
      </SafeAreaView>
    );
  }

  return null;
}

// ─── Styles (same as before) ─────────────────────────────────
const styles = StyleSheet.create({
  container: { flex: 1 },
  bgImage: { flex: 1, width: '100%', height: '100%' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.95)', paddingTop: 45, paddingHorizontal: 16, paddingBottom: 12,
    borderBottomLeftRadius: 20, borderBottomRightRadius: 20, elevation: 5,
  },
  backBtn: { backgroundColor: '#4CAF50', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, minWidth: 70, alignItems: 'center' },
  backText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  headerCenter: { alignItems: 'center', flex: 1, marginHorizontal: 10 },
  headerTitle: { fontSize: 16, fontWeight: 'bold', color: '#2c3e50', textAlign: 'center' },
  headerSubtitle: { fontSize: 11, color: '#7f8c8d', marginTop: 2 },
  headerRight: { alignItems: 'center' },
  progressText: { color: '#2c3e50', fontSize: 14, fontWeight: '600' },
  categoryContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  categoryTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff', marginBottom: 30, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 1, height: 1 }, textShadowRadius: 3 },
  categoryCard: { backgroundColor: 'rgba(255,255,255,0.95)', padding: 25, marginVertical: 10, borderRadius: 15, width: '80%', alignItems: 'center', elevation: 5, borderWidth: 2, borderColor: '#4CAF50' },
  categoryEmoji: { fontSize: 40 },
  categoryName: { fontSize: 22, fontWeight: 'bold', color: '#2c3e50', marginTop: 8 },
  categorySubtitle: { fontSize: 14, color: '#7f8c8d', marginTop: 4 },
  selectedLetterBox: { backgroundColor: '#4CAF50', width: 50, height: 50, borderRadius: 25, justifyContent: 'center', alignItems: 'center', marginTop: 5 },
  selectedLetterLarge: { fontSize: 28, fontWeight: 'bold', color: '#fff' },
  gridContainer: { paddingHorizontal: 15, paddingBottom: 30 },
  letterTile: { width: CARD_SIZE, height: CARD_SIZE + 30, margin: 4, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', borderWidth: 2, borderColor: '#e2e8f0', elevation: 3 },
  invalidLetterTile: { backgroundColor: '#f5f5f5', borderColor: '#e0e0e0', opacity: 0.6 },
  letterText: { fontSize: 26, fontWeight: 'bold', color: '#2c3e50' },
  invalidLetterText: { color: '#bdbdbd' },
  combinedPreview: { fontSize: 11, color: '#4CAF50', marginTop: 4, fontWeight: '600' },
  invalidCombinedPreview: { color: '#ccc' },
  notAvailable: { position: 'absolute', top: 3, right: 8, fontSize: 12, color: '#ef4444', fontWeight: 'bold' },
  tile: { width: CARD_SIZE, height: CARD_SIZE + 30, margin: 4, borderRadius: 12, alignItems: 'center', justifyContent: 'center', position: 'relative', elevation: 3, overflow: 'hidden' },
  tileUnlocked: { backgroundColor: '#fff', borderWidth: 2, borderColor: '#e2e8f0' },
  tileLocked: { backgroundColor: '#4b4b4b', opacity: 0.7 },
  tileName: { fontSize: 10, fontWeight: '600', color: '#1e293b', marginTop: 2, textAlign: 'center' },
  tileNameLocked: { color: '#94a3b8' },
  middleLetterBadge: { fontSize: 22, fontWeight: 'bold', color: '#4CAF50' },
  completedBadge: { position: 'absolute', top: 3, right: 3, width: 18, height: 18, borderRadius: 9, backgroundColor: '#22c55e', justifyContent: 'center', alignItems: 'center', zIndex: 10 },
  completedText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  attemptsBadge: { position: 'absolute', bottom: 3, right: 3, backgroundColor: '#f59e0b', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 8, zIndex: 10 },
  attemptsText: { color: '#fff', fontSize: 8, fontWeight: '700' },
  lockOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  lockIcon: { fontSize: 24 },
  progressBarWrap: { marginHorizontal: 15, marginTop: 10 },
  progressBarBg: { height: 6, backgroundColor: '#e2e8f0', borderRadius: 3, overflow: 'hidden' },
  progressBarFill: { height: 6, backgroundColor: '#C8F547', borderRadius: 3 },
  progressBarText: { textAlign: 'center', marginTop: 4, fontSize: 10, color: '#64748b', fontWeight: '600' },
  legend: { flexDirection: 'row', justifyContent: 'center', gap: 16, marginVertical: 8 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 10, color: '#64748b' },
});