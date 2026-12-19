

// whats called after applab-api has finished initalizing
function inject() {
  // pollyfill synchronous db calls
  (function () {
    const api = Applab.storage;
    let rv = null;
    const handleSuccess = function (v) {
      (rv = v, typeof this === "function" && this(v));
    };
    const handleError = function (e) {
      (rv = e, (typeof this === "function" ? this : console.warn)(e));
    };
    Object.defineProperties(window, {
      setKeyValueSync: {
        value: function (k, v, c, e) {
          t = handleSuccess.bind(c);
          r = handleError.bind(e);
          try {
            api.setKeyValue(k, v, t, r);
            return rv;
          } catch (e) {
            r.call(__windowProxy, e);
          }
        },
        writable: false
      },
      getKeyValueSync: {
        value: function (k, c, e) {
          t = handleSuccess.bind(c);
          r = handleError.bind(e);
          try {
            api.getKeyValue(k, t, r);
            return rv;
          } catch (e) {
            r.call(__windowProxy, e);
          }
        },
        writable: false
      },
      getColumn: {
        value: function (t, c, y, n) {
          x = handleSuccess.bind(y);
          z = handleError.bind(n);
          try {
            if (typeof t !== "string" || typeof c !== "string") {
              throw "invalad param(s): table or column is not a string";
            }
            var table = JSON.parse(localStorage.getItem('datablock')).tables[t];
            var column = [];
            for (var i = 0; i < table.records.length; i += 1) {
              var record = table.records[i];
              column.push(record[c] !== undefined ? record[c] : null);
            }
            x.call(__windowProxy, column);
            return rv;
          } catch (e) {
            z.call(__windowProxy, e);
          }
        },
        writable: false
      },
      createRecordSync: {
        value: function (t, r, y, n) {
          x = handleSuccess.bind(y);
          z = handleError.bind(n);
          try {
            if (typeof t !== "string" || typeof r !== "object" || r === null) {
              throw "invalid param(s): table <string> or record <object> is an invalid type";
            }
            var db = JSON.parse(localStorage.datablock);
            r = typeof r === "string" ? JSON.parse(r) : r;
            if (db.tables[t] === undefined) {
              db.tables[t] = {
                records: [],
                nextId: 1
              };
            }
            r.id = db.tables[t].nextId++;
            db.tables[t].records.push(r);
            localStorage.datablock = JSON.stringify(db);
            x.call(__windowProxy, true);
            return rv;
          } catch (e) {
            z.call(__windowProxy, e);
          }
        },
        writable: false
      },
      readRecordsSync: {
        value: function (t, y, n) {
          x = handleSuccess.bind(y);
          z = handleError.bind(n);
          try {
            if (typeof t !== "string") {
              throw "invalid param: table <string> is invalid";
            }
            var table = JSON.parse(localStorage.getItem('datablock')).tables[t];
            x.call(__windowProxy, table.records);
            return rv;
          } catch (e) {
            z.call(__windowProxy, e);
          }
        },
        writtable: false
      },
      updateRecordSync: {
        value: function (t, r, y, n) {
          x = handleSuccess.bind(y);
          z = handleError.bind(n);
          try {
            if (typeof t !== "string" || typeof r !== "object" || r === null) {
              throw "invalid param(s): table <string>, record <object>";
            }
            if (typeof r.id !== "number" && r.id > -1 && r.id < Infinity) {
              throw "invalid record entry id";
            }
            var db = JSON.parse(localStorage.datablock);
            var table = db.tables[t];
            r = typeof r === "string" ? JSON.parse(r) : r;
            var index = table.records.findIndex(function (o) {
              return o.id === r.id;
            });
            if (index > -1) {
              table.records[index] = r;
              localStorage.datablock = JSON.stringify(db);
              if (typeof onSuccess === "function") {
                onSuccess.call(__windowProxy, table.records);
              }
            } else {
              throw `error ${t} has no such entry`;
            }
            x.call(__windowProxy, true);
            return rv;
          } catch (e) {
            z.call(__windowProxy, e);
          }
        },
        writable: false
      },
      deleteRecordSync: {
        value: function (t, r, y, n) {
          x = handleSuccess.bind(y);
          z = handleError.bind(n);
          try {
            if (typeof t !== "string" || typeof r !== "object" || r === null) {
              throw "invalid param(s): table <string>, record <object>";
            }
            if (typeof r.id !== "number" && r.id > -1 && r.id < Infinity) {
              throw "invalid record entry id";
            }
            var db = JSON.parse(localStorage.datablock);
            var table = db.tables[t];
            var index = table.records.findIndex(function (o) {
              return o.id === r.id;
            });
            if (table === undefined || index < 0) {
              throw `failed to remove record on table "${t}" at id "${r}"`;
            }
            table.records.splice(index, 1);
            localStorage.datablock = JSON.stringify(db);
            x.call(__windowProxy, true);
            return rv;
          } catch (e) {
            z.call(__windowProxy, e);
          }
        },
        writable: false
      }
    });
  }).call(__windowProxy);
  // add autoscaler
  (function () {
    let element = document.getElementById("divApplab");
    let width = "320px";
    let height = "450px";
    let scaling;
    function rescale() {
      scaling = "scale(" + window.innerHeight / 450 + ")";
      if (element.style.width === width && element.style.height === height) {
        element.style["transform"] = scaling;
      }
    }
    rescale.call(__windowProxy);
    window.onresize = rescale;
    element.style["transform-origin"] = "top left";
    const observer = new MutationObserver((mutations, observe) => {
      for (let mutation of mutations) {
        let targetStyle = mutation.target.style;
        if (mutation.attributeName === "style") {
          if ((targetStyle.width !== width || targetStyle.height !== height) && targetStyle.transform !== "") {
            targetStyle.transform = "";
          } else if (targetStyle.width === width && targetStyle.height === height) {
            if (targetStyle.transform === "") {
              targetStyle.width = width;
              targetStyle.height = height;
              targetStyle.transform = scaling;
            }
          }
        }
      }
    });
    observer.observe(element, {
      attributes: true
    });
  }).call(__windowProxy);
  // prime the icon canvas
  setProperty.call(__windowProxy, "BBA1E1582A51E627F185162F66A03477", "image", "icon://fa-search");
  setTimeout.call(__windowProxy, function () {
    document.body.querySelector("#BBA1E1582A51E627F185162F66A03477").remove();
  }, 3e3);
    
  // pollyfill ES5 dependency
  Object.defineProperties(Object.prototype,{apply:{value:function(fn,args){if(typeof this==="object"&&"length"in this){return Function.prototype.apply.call(this,fn,args)}},enumerable:false,configurable:true,writable:true},concat:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.concat.apply(this,arguments)}return[]},enumerable:false,configurable:true,writable:true},every:{value:function(cb,_this){if(typeof this==="object"&&"length"in this){return Array.prototype.every.call(this,cb,_this)}return false},enumerable:false,configurable:true,writable:true},indexOf:{value:function(search,fromIndex){if(typeof this==="object"&&"length"in this){return Array.prototype.indexOf.call(this,search,fromIndex)}return -1},enumerable:false,configurable:true,writable:true},filter:{value:function(cb,_this){if(typeof this==="object"&&"length"in this){return Array.prototype.filter.call(this,cb,_this)}return[]},enumerable:false,configurable:true,writable:true},forEach:{value:function(cb,_this){if(typeof this==="object"&&"length"in this){return Array.prototype.forEach.call(this,cb,_this)}},enumerable:false,configurable:true,writable:true},join:{value:function(separator){if(typeof this==="object"&&"length"in this){return Array.prototype.join.call(this,separator)}return ""},enumerable:false,configurable:true,writable:true},lastIndexOf:{value:function(search,fromIndex){if(typeof this==="object"&&"length"in this){return Array.prototype.lastIndexOf.call(this,search,fromIndex)}return -1},enumerable:false,configurable:true,writable:true},map:{value:function(cb,_this){if(typeof this==="object"&&"length"in this){const mapped=[];for(let i in this){mapped.push(cb.call(_this, this[i], Number(i)))}return mapped}},enumerable:false,configurable:true,writable:true},push:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.push.apply(this,arguments)}return 0},enumerable:false,configurable:true,writable:true},pop:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.pop.apply(this)}return undefined},enumerable:false,configurable:true,writable:true},reduce:{value:function(cb,startValue){if(typeof this==="object"&&"length"in this){return Array.prototype.reduce.call(this,cb,startValue)}throw new TypeError("Cannot call reduce on a non-array object")},enumerable:false,configurable:true,writable:true},some:{value:function(cb,_this){if(typeof this==="object"&&"length"in this){return Array.prototype.some.call(this,cb,_this)}return false},enumerable:false,configurable:true,writable:true},shift:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.shift.call(this)}return undefined},enumerable:false,configurable:true,writable:true},splice:{value:function(start,amount,...items){if(typeof this==="object"&&"length"in this){return Array.prototype.splice.call(this,start,amount,...items)}return[]},enumerable:false,configurable:true,writable:true},unshift:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.unshift.apply(this,arguments)}return 0},enumerable:false,configurable:true,writable:true},reverse:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.reverse.call(this)}return this},enumerable:false,configurable:true,writable:true},slice:{value:function(){if(typeof this==="object"&&"length"in this){return Array.prototype.slice.apply(this,arguments)}},enumerable:false,configurable:true,writable:true},sort:{value:function(cb){if(typeof this==="object"&&"length"in this){return Array.prototype.sort.call(this,cb)}return this},enumerable:false,configurable:true,writable:true}});

  (async function() {
    var storage = new WatermelonKatanaStorage(window.EXPORT_OPTIONS.channel);
    var makeCallback = function(fn,thisArg) {
      const expectedArgs = fn.length;
      return function(...args) {
        let onSuccess = () => {};
        let onError = () => {};
        const extraArgs = args.slice(expectedArgs);
        const fnArgs = args.slice(0, expectedArgs);
        if (typeof extraArgs[0] === 'function') {
          onSuccess = extraArgs[0];
        }
        if (typeof extraArgs[1] === 'function') {
          onError = extraArgs[1];
        }
        var promise = fn.apply(thisArg, fnArgs);
        promise.then(onSuccess).catch(onError);
        return promise;
      };
    };
    var __storage__ = Applab.storage;
    Object.getOwnPropertyNames(Object.getPrototypeOf(storage)).slice(6).forEach(v=>__storage__[v]=makeCallback(storage[v],storage));
    var code;
    var libraryList = Array.isArray(window._LIBRARY_LIST_) ? window._LIBRARY_LIST_ : [];
    var libraryCode = {};
    await Promise.all([
      (async function() {
        var userId = await WatermelonKatanaStorage.getUserId();
        window.getUserId = function() {
          return userId;
        }
      })(),
      fetch("code.js").then(function(response) {
        if (!response.ok) {
          throw new Error("Unable to load the project source: code.js (HTTP " + response.status + ")");
        }
        return response.text();
      }).then(function(source) {
        code = source;
      })
    ].concat(libraryList.map(function(libraryPath) {
      if (typeof libraryPath !== "string" || !libraryPath) {
        throw new Error("The project library manifest contains an invalid path.");
      }
      return fetch(libraryPath).then(function(response) {
        if (!response.ok) {
          throw new Error("Unable to load project library " + libraryPath + " (HTTP " + response.status + ")");
        }
        return response.text();
      }).then(function(source) {
        libraryCode[libraryPath] = source;
      });
    })));
    for (var i = 0; i < libraryList.length; i++) {
      var libraryPath = libraryList[i];
      if (!Object.prototype.hasOwnProperty.call(libraryCode, libraryPath)) {
        throw new Error("The project library was not loaded: " + libraryPath);
      }
      let libraryScript = document.createElement("script");
      libraryScript.textContent = libraryCode[libraryPath];
      document.head.appendChild(libraryScript);
    }
    let script = document.createElement("script");
    script.textContent = code;
    document.head.appendChild(script);
  })();
}
