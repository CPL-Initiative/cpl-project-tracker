(() => {
  var gt = (e, t) => () => (t || e((t = { exports: {} }).exports, t), t.exports);
  var xu = gt((F) => {
    "use strict";
    var Vr = Symbol.for("react.element"),
      j1 = Symbol.for("react.portal"),
      V1 = Symbol.for("react.fragment"),
      $1 = Symbol.for("react.strict_mode"),
      Q1 = Symbol.for("react.profiler"),
      K1 = Symbol.for("react.provider"),
      Y1 = Symbol.for("react.context"),
      J1 = Symbol.for("react.forward_ref"),
      q1 = Symbol.for("react.suspense"),
      X1 = Symbol.for("react.memo"),
      Z1 = Symbol.for("react.lazy"),
      vu = Symbol.iterator;
    function eh(e) {
      return e === null || typeof e != "object"
        ? null
        : ((e = (vu && e[vu]) || e["@@iterator"]), typeof e == "function" ? e : null);
    }
    var Cu = {
        isMounted: function () {
          return !1;
        },
        enqueueForceUpdate: function () {},
        enqueueReplaceState: function () {},
        enqueueSetState: function () {},
      },
      Su = Object.assign,
      wu = {};
    function er(e, t, n) {
      ((this.props = e), (this.context = t), (this.refs = wu), (this.updater = n || Cu));
    }
    er.prototype.isReactComponent = {};
    er.prototype.setState = function (e, t) {
      if (typeof e != "object" && typeof e != "function" && e != null)
        throw Error(
          "setState(...): takes an object of state variables to update or a function which returns an object of state variables.",
        );
      this.updater.enqueueSetState(this, e, t, "setState");
    };
    er.prototype.forceUpdate = function (e) {
      this.updater.enqueueForceUpdate(this, e, "forceUpdate");
    };
    function Pu() {}
    Pu.prototype = er.prototype;
    function is(e, t, n) {
      ((this.props = e), (this.context = t), (this.refs = wu), (this.updater = n || Cu));
    }
    var os = (is.prototype = new Pu());
    os.constructor = is;
    Su(os, er.prototype);
    os.isPureReactComponent = !0;
    var Au = Array.isArray,
      ku = Object.prototype.hasOwnProperty,
      as = { current: null },
      Tu = { key: !0, ref: !0, __self: !0, __source: !0 };
    function Eu(e, t, n) {
      var r,
        i = {},
        o = null,
        s = null;
      if (t != null)
        for (r in (t.ref !== void 0 && (s = t.ref), t.key !== void 0 && (o = "" + t.key), t))
          ku.call(t, r) && !Tu.hasOwnProperty(r) && (i[r] = t[r]);
      var l = arguments.length - 2;
      if (l === 1) i.children = n;
      else if (1 < l) {
        for (var c = Array(l), h = 0; h < l; h++) c[h] = arguments[h + 2];
        i.children = c;
      }
      if (e && e.defaultProps) for (r in ((l = e.defaultProps), l)) i[r] === void 0 && (i[r] = l[r]);
      return { $$typeof: Vr, type: e, key: o, ref: s, props: i, _owner: as.current };
    }
    function th(e, t) {
      return { $$typeof: Vr, type: e.type, key: t, ref: e.ref, props: e.props, _owner: e._owner };
    }
    function ss(e) {
      return typeof e == "object" && e !== null && e.$$typeof === Vr;
    }
    function nh(e) {
      var t = { "=": "=0", ":": "=2" };
      return (
        "$" +
        e.replace(/[=:]/g, function (n) {
          return t[n];
        })
      );
    }
    var bu = /\/+/g;
    function rs(e, t) {
      return typeof e == "object" && e !== null && e.key != null ? nh("" + e.key) : t.toString(36);
    }
    function so(e, t, n, r, i) {
      var o = typeof e;
      (o === "undefined" || o === "boolean") && (e = null);
      var s = !1;
      if (e === null) s = !0;
      else
        switch (o) {
          case "string":
          case "number":
            s = !0;
            break;
          case "object":
            switch (e.$$typeof) {
              case Vr:
              case j1:
                s = !0;
            }
        }
      if (s)
        return (
          (s = e),
          (i = i(s)),
          (e = r === "" ? "." + rs(s, 0) : r),
          Au(i)
            ? ((n = ""),
              e != null && (n = e.replace(bu, "$&/") + "/"),
              so(i, t, n, "", function (h) {
                return h;
              }))
            : i != null &&
              (ss(i) &&
                (i = th(i, n + (!i.key || (s && s.key === i.key) ? "" : ("" + i.key).replace(bu, "$&/") + "/") + e)),
              t.push(i)),
          1
        );
      if (((s = 0), (r = r === "" ? "." : r + ":"), Au(e)))
        for (var l = 0; l < e.length; l++) {
          o = e[l];
          var c = r + rs(o, l);
          s += so(o, t, n, c, i);
        }
      else if (((c = eh(e)), typeof c == "function"))
        for (e = c.call(e), l = 0; !(o = e.next()).done;)
          ((o = o.value), (c = r + rs(o, l++)), (s += so(o, t, n, c, i)));
      else if (o === "object")
        throw (
          (t = String(e)),
          Error(
            "Objects are not valid as a React child (found: " +
              (t === "[object Object]" ? "object with keys {" + Object.keys(e).join(", ") + "}" : t) +
              "). If you meant to render a collection of children, use an array instead.",
          )
        );
      return s;
    }
    function ao(e, t, n) {
      if (e == null) return e;
      var r = [],
        i = 0;
      return (
        so(e, r, "", "", function (o) {
          return t.call(n, o, i++);
        }),
        r
      );
    }
    function rh(e) {
      if (e._status === -1) {
        var t = e._result;
        ((t = t()),
          t.then(
            function (n) {
              (e._status === 0 || e._status === -1) && ((e._status = 1), (e._result = n));
            },
            function (n) {
              (e._status === 0 || e._status === -1) && ((e._status = 2), (e._result = n));
            },
          ),
          e._status === -1 && ((e._status = 0), (e._result = t)));
      }
      if (e._status === 1) return e._result.default;
      throw e._result;
    }
    var Se = { current: null },
      lo = { transition: null },
      ih = { ReactCurrentDispatcher: Se, ReactCurrentBatchConfig: lo, ReactCurrentOwner: as };
    function Iu() {
      throw Error("act(...) is not supported in production builds of React.");
    }
    F.Children = {
      map: ao,
      forEach: function (e, t, n) {
        ao(
          e,
          function () {
            t.apply(this, arguments);
          },
          n,
        );
      },
      count: function (e) {
        var t = 0;
        return (
          ao(e, function () {
            t++;
          }),
          t
        );
      },
      toArray: function (e) {
        return (
          ao(e, function (t) {
            return t;
          }) || []
        );
      },
      only: function (e) {
        if (!ss(e)) throw Error("React.Children.only expected to receive a single React element child.");
        return e;
      },
    };
    F.Component = er;
    F.Fragment = V1;
    F.Profiler = Q1;
    F.PureComponent = is;
    F.StrictMode = $1;
    F.Suspense = q1;
    F.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = ih;
    F.act = Iu;
    F.cloneElement = function (e, t, n) {
      if (e == null)
        throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + e + ".");
      var r = Su({}, e.props),
        i = e.key,
        o = e.ref,
        s = e._owner;
      if (t != null) {
        if (
          (t.ref !== void 0 && ((o = t.ref), (s = as.current)),
          t.key !== void 0 && (i = "" + t.key),
          e.type && e.type.defaultProps)
        )
          var l = e.type.defaultProps;
        for (c in t) ku.call(t, c) && !Tu.hasOwnProperty(c) && (r[c] = t[c] === void 0 && l !== void 0 ? l[c] : t[c]);
      }
      var c = arguments.length - 2;
      if (c === 1) r.children = n;
      else if (1 < c) {
        l = Array(c);
        for (var h = 0; h < c; h++) l[h] = arguments[h + 2];
        r.children = l;
      }
      return { $$typeof: Vr, type: e.type, key: i, ref: o, props: r, _owner: s };
    };
    F.createContext = function (e) {
      return (
        (e = {
          $$typeof: Y1,
          _currentValue: e,
          _currentValue2: e,
          _threadCount: 0,
          Provider: null,
          Consumer: null,
          _defaultValue: null,
          _globalName: null,
        }),
        (e.Provider = { $$typeof: K1, _context: e }),
        (e.Consumer = e)
      );
    };
    F.createElement = Eu;
    F.createFactory = function (e) {
      var t = Eu.bind(null, e);
      return ((t.type = e), t);
    };
    F.createRef = function () {
      return { current: null };
    };
    F.forwardRef = function (e) {
      return { $$typeof: J1, render: e };
    };
    F.isValidElement = ss;
    F.lazy = function (e) {
      return { $$typeof: Z1, _payload: { _status: -1, _result: e }, _init: rh };
    };
    F.memo = function (e, t) {
      return { $$typeof: X1, type: e, compare: t === void 0 ? null : t };
    };
    F.startTransition = function (e) {
      var t = lo.transition;
      lo.transition = {};
      try {
        e();
      } finally {
        lo.transition = t;
      }
    };
    F.unstable_act = Iu;
    F.useCallback = function (e, t) {
      return Se.current.useCallback(e, t);
    };
    F.useContext = function (e) {
      return Se.current.useContext(e);
    };
    F.useDebugValue = function () {};
    F.useDeferredValue = function (e) {
      return Se.current.useDeferredValue(e);
    };
    F.useEffect = function (e, t) {
      return Se.current.useEffect(e, t);
    };
    F.useId = function () {
      return Se.current.useId();
    };
    F.useImperativeHandle = function (e, t, n) {
      return Se.current.useImperativeHandle(e, t, n);
    };
    F.useInsertionEffect = function (e, t) {
      return Se.current.useInsertionEffect(e, t);
    };
    F.useLayoutEffect = function (e, t) {
      return Se.current.useLayoutEffect(e, t);
    };
    F.useMemo = function (e, t) {
      return Se.current.useMemo(e, t);
    };
    F.useReducer = function (e, t, n) {
      return Se.current.useReducer(e, t, n);
    };
    F.useRef = function (e) {
      return Se.current.useRef(e);
    };
    F.useState = function (e) {
      return Se.current.useState(e);
    };
    F.useSyncExternalStore = function (e, t, n) {
      return Se.current.useSyncExternalStore(e, t, n);
    };
    F.useTransition = function () {
      return Se.current.useTransition();
    };
    F.version = "18.3.1";
  });
  var ls = gt((E2, Lu) => {
    "use strict";
    Lu.exports = xu();
  });
  var _u = gt(($) => {
    "use strict";
    function fs(e, t) {
      var n = e.length;
      e.push(t);
      e: for (; 0 < n;) {
        var r = (n - 1) >>> 1,
          i = e[r];
        if (0 < co(i, t)) ((e[r] = t), (e[n] = i), (n = r));
        else break e;
      }
    }
    function et(e) {
      return e.length === 0 ? null : e[0];
    }
    function fo(e) {
      if (e.length === 0) return null;
      var t = e[0],
        n = e.pop();
      if (n !== t) {
        e[0] = n;
        e: for (var r = 0, i = e.length, o = i >>> 1; r < o;) {
          var s = 2 * (r + 1) - 1,
            l = e[s],
            c = s + 1,
            h = e[c];
          if (0 > co(l, n))
            c < i && 0 > co(h, l) ? ((e[r] = h), (e[c] = n), (r = c)) : ((e[r] = l), (e[s] = n), (r = s));
          else if (c < i && 0 > co(h, n)) ((e[r] = h), (e[c] = n), (r = c));
          else break e;
        }
      }
      return t;
    }
    function co(e, t) {
      var n = e.sortIndex - t.sortIndex;
      return n !== 0 ? n : e.id - t.id;
    }
    typeof performance == "object" && typeof performance.now == "function"
      ? ((Ru = performance),
        ($.unstable_now = function () {
          return Ru.now();
        }))
      : ((cs = Date),
        (Mu = cs.now()),
        ($.unstable_now = function () {
          return cs.now() - Mu;
        }));
    var Ru,
      cs,
      Mu,
      mt = [],
      Kt = [],
      oh = 1,
      Ue = null,
      ye = 3,
      po = !1,
      Tn = !1,
      Qr = !1,
      Du = typeof setTimeout == "function" ? setTimeout : null,
      Wu = typeof clearTimeout == "function" ? clearTimeout : null,
      Bu = typeof setImmediate < "u" ? setImmediate : null;
    typeof navigator < "u" &&
      navigator.scheduling !== void 0 &&
      navigator.scheduling.isInputPending !== void 0 &&
      navigator.scheduling.isInputPending.bind(navigator.scheduling);
    function ps(e) {
      for (var t = et(Kt); t !== null;) {
        if (t.callback === null) fo(Kt);
        else if (t.startTime <= e) (fo(Kt), (t.sortIndex = t.expirationTime), fs(mt, t));
        else break;
        t = et(Kt);
      }
    }
    function hs(e) {
      if (((Qr = !1), ps(e), !Tn))
        if (et(mt) !== null) ((Tn = !0), ms(gs));
        else {
          var t = et(Kt);
          t !== null && ys(hs, t.startTime - e);
        }
    }
    function gs(e, t) {
      ((Tn = !1), Qr && ((Qr = !1), Wu(Kr), (Kr = -1)), (po = !0));
      var n = ye;
      try {
        for (ps(t), Ue = et(mt); Ue !== null && (!(Ue.expirationTime > t) || (e && !Hu()));) {
          var r = Ue.callback;
          if (typeof r == "function") {
            ((Ue.callback = null), (ye = Ue.priorityLevel));
            var i = r(Ue.expirationTime <= t);
            ((t = $.unstable_now()), typeof i == "function" ? (Ue.callback = i) : Ue === et(mt) && fo(mt), ps(t));
          } else fo(mt);
          Ue = et(mt);
        }
        if (Ue !== null) var o = !0;
        else {
          var s = et(Kt);
          (s !== null && ys(hs, s.startTime - t), (o = !1));
        }
        return o;
      } finally {
        ((Ue = null), (ye = n), (po = !1));
      }
    }
    var ho = !1,
      uo = null,
      Kr = -1,
      Ou = 5,
      Fu = -1;
    function Hu() {
      return !($.unstable_now() - Fu < Ou);
    }
    function us() {
      if (uo !== null) {
        var e = $.unstable_now();
        Fu = e;
        var t = !0;
        try {
          t = uo(!0, e);
        } finally {
          t ? $r() : ((ho = !1), (uo = null));
        }
      } else ho = !1;
    }
    var $r;
    typeof Bu == "function"
      ? ($r = function () {
          Bu(us);
        })
      : typeof MessageChannel < "u"
        ? ((ds = new MessageChannel()),
          (Nu = ds.port2),
          (ds.port1.onmessage = us),
          ($r = function () {
            Nu.postMessage(null);
          }))
        : ($r = function () {
            Du(us, 0);
          });
    var ds, Nu;
    function ms(e) {
      ((uo = e), ho || ((ho = !0), $r()));
    }
    function ys(e, t) {
      Kr = Du(function () {
        e($.unstable_now());
      }, t);
    }
    $.unstable_IdlePriority = 5;
    $.unstable_ImmediatePriority = 1;
    $.unstable_LowPriority = 4;
    $.unstable_NormalPriority = 3;
    $.unstable_Profiling = null;
    $.unstable_UserBlockingPriority = 2;
    $.unstable_cancelCallback = function (e) {
      e.callback = null;
    };
    $.unstable_continueExecution = function () {
      Tn || po || ((Tn = !0), ms(gs));
    };
    $.unstable_forceFrameRate = function (e) {
      0 > e || 125 < e
        ? console.error(
            "forceFrameRate takes a positive int between 0 and 125, forcing frame rates higher than 125 fps is not supported",
          )
        : (Ou = 0 < e ? Math.floor(1e3 / e) : 5);
    };
    $.unstable_getCurrentPriorityLevel = function () {
      return ye;
    };
    $.unstable_getFirstCallbackNode = function () {
      return et(mt);
    };
    $.unstable_next = function (e) {
      switch (ye) {
        case 1:
        case 2:
        case 3:
          var t = 3;
          break;
        default:
          t = ye;
      }
      var n = ye;
      ye = t;
      try {
        return e();
      } finally {
        ye = n;
      }
    };
    $.unstable_pauseExecution = function () {};
    $.unstable_requestPaint = function () {};
    $.unstable_runWithPriority = function (e, t) {
      switch (e) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
          break;
        default:
          e = 3;
      }
      var n = ye;
      ye = e;
      try {
        return t();
      } finally {
        ye = n;
      }
    };
    $.unstable_scheduleCallback = function (e, t, n) {
      var r = $.unstable_now();
      switch (
        (typeof n == "object" && n !== null
          ? ((n = n.delay), (n = typeof n == "number" && 0 < n ? r + n : r))
          : (n = r),
        e)
      ) {
        case 1:
          var i = -1;
          break;
        case 2:
          i = 250;
          break;
        case 5:
          i = 1073741823;
          break;
        case 4:
          i = 1e4;
          break;
        default:
          i = 5e3;
      }
      return (
        (i = n + i),
        (e = { id: oh++, callback: t, priorityLevel: e, startTime: n, expirationTime: i, sortIndex: -1 }),
        n > r
          ? ((e.sortIndex = n),
            fs(Kt, e),
            et(mt) === null && e === et(Kt) && (Qr ? (Wu(Kr), (Kr = -1)) : (Qr = !0), ys(hs, n - r)))
          : ((e.sortIndex = i), fs(mt, e), Tn || po || ((Tn = !0), ms(gs))),
        e
      );
    };
    $.unstable_shouldYield = Hu;
    $.unstable_wrapCallback = function (e) {
      var t = ye;
      return function () {
        var n = ye;
        ye = t;
        try {
          return e.apply(this, arguments);
        } finally {
          ye = n;
        }
      };
    };
  });
  var Gu = gt((x2, zu) => {
    "use strict";
    zu.exports = _u();
  });
  var Qf = gt((ze) => {
    "use strict";
    var ah = ls(),
      He = Gu();
    function P(e) {
      for (var t = "https://reactjs.org/docs/error-decoder.html?invariant=" + e, n = 1; n < arguments.length; n++)
        t += "&args[]=" + encodeURIComponent(arguments[n]);
      return (
        "Minified React error #" +
        e +
        "; visit " +
        t +
        " for the full message or use the non-minified dev environment for full errors and additional helpful warnings."
      );
    }
    var Yd = new Set(),
      mi = {};
    function Hn(e, t) {
      (Cr(e, t), Cr(e + "Capture", t));
    }
    function Cr(e, t) {
      for (mi[e] = t, e = 0; e < t.length; e++) Yd.add(t[e]);
    }
    var Rt = !(typeof window > "u" || typeof window.document > "u" || typeof window.document.createElement > "u"),
      _s = Object.prototype.hasOwnProperty,
      sh =
        /^[:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD][:A-Z_a-z\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u02FF\u0370-\u037D\u037F-\u1FFF\u200C-\u200D\u2070-\u218F\u2C00-\u2FEF\u3001-\uD7FF\uF900-\uFDCF\uFDF0-\uFFFD\-.0-9\u00B7\u0300-\u036F\u203F-\u2040]*$/,
      Uu = {},
      ju = {};
    function lh(e) {
      return _s.call(ju, e) ? !0 : _s.call(Uu, e) ? !1 : sh.test(e) ? (ju[e] = !0) : ((Uu[e] = !0), !1);
    }
    function ch(e, t, n, r) {
      if (n !== null && n.type === 0) return !1;
      switch (typeof t) {
        case "function":
        case "symbol":
          return !0;
        case "boolean":
          return r
            ? !1
            : n !== null
              ? !n.acceptsBooleans
              : ((e = e.toLowerCase().slice(0, 5)), e !== "data-" && e !== "aria-");
        default:
          return !1;
      }
    }
    function uh(e, t, n, r) {
      if (t === null || typeof t > "u" || ch(e, t, n, r)) return !0;
      if (r) return !1;
      if (n !== null)
        switch (n.type) {
          case 3:
            return !t;
          case 4:
            return t === !1;
          case 5:
            return isNaN(t);
          case 6:
            return isNaN(t) || 1 > t;
        }
      return !1;
    }
    function ke(e, t, n, r, i, o, s) {
      ((this.acceptsBooleans = t === 2 || t === 3 || t === 4),
        (this.attributeName = r),
        (this.attributeNamespace = i),
        (this.mustUseProperty = n),
        (this.propertyName = e),
        (this.type = t),
        (this.sanitizeURL = o),
        (this.removeEmptyString = s));
    }
    var he = {};
    "children dangerouslySetInnerHTML defaultValue defaultChecked innerHTML suppressContentEditableWarning suppressHydrationWarning style"
      .split(" ")
      .forEach(function (e) {
        he[e] = new ke(e, 0, !1, e, null, !1, !1);
      });
    [
      ["acceptCharset", "accept-charset"],
      ["className", "class"],
      ["htmlFor", "for"],
      ["httpEquiv", "http-equiv"],
    ].forEach(function (e) {
      var t = e[0];
      he[t] = new ke(t, 1, !1, e[1], null, !1, !1);
    });
    ["contentEditable", "draggable", "spellCheck", "value"].forEach(function (e) {
      he[e] = new ke(e, 2, !1, e.toLowerCase(), null, !1, !1);
    });
    ["autoReverse", "externalResourcesRequired", "focusable", "preserveAlpha"].forEach(function (e) {
      he[e] = new ke(e, 2, !1, e, null, !1, !1);
    });
    "allowFullScreen async autoFocus autoPlay controls default defer disabled disablePictureInPicture disableRemotePlayback formNoValidate hidden loop noModule noValidate open playsInline readOnly required reversed scoped seamless itemScope"
      .split(" ")
      .forEach(function (e) {
        he[e] = new ke(e, 3, !1, e.toLowerCase(), null, !1, !1);
      });
    ["checked", "multiple", "muted", "selected"].forEach(function (e) {
      he[e] = new ke(e, 3, !0, e, null, !1, !1);
    });
    ["capture", "download"].forEach(function (e) {
      he[e] = new ke(e, 4, !1, e, null, !1, !1);
    });
    ["cols", "rows", "size", "span"].forEach(function (e) {
      he[e] = new ke(e, 6, !1, e, null, !1, !1);
    });
    ["rowSpan", "start"].forEach(function (e) {
      he[e] = new ke(e, 5, !1, e.toLowerCase(), null, !1, !1);
    });
    var Ml = /[\-:]([a-z])/g;
    function Bl(e) {
      return e[1].toUpperCase();
    }
    "accent-height alignment-baseline arabic-form baseline-shift cap-height clip-path clip-rule color-interpolation color-interpolation-filters color-profile color-rendering dominant-baseline enable-background fill-opacity fill-rule flood-color flood-opacity font-family font-size font-size-adjust font-stretch font-style font-variant font-weight glyph-name glyph-orientation-horizontal glyph-orientation-vertical horiz-adv-x horiz-origin-x image-rendering letter-spacing lighting-color marker-end marker-mid marker-start overline-position overline-thickness paint-order panose-1 pointer-events rendering-intent shape-rendering stop-color stop-opacity strikethrough-position strikethrough-thickness stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin stroke-miterlimit stroke-opacity stroke-width text-anchor text-decoration text-rendering underline-position underline-thickness unicode-bidi unicode-range units-per-em v-alphabetic v-hanging v-ideographic v-mathematical vector-effect vert-adv-y vert-origin-x vert-origin-y word-spacing writing-mode xmlns:xlink x-height"
      .split(" ")
      .forEach(function (e) {
        var t = e.replace(Ml, Bl);
        he[t] = new ke(t, 1, !1, e, null, !1, !1);
      });
    "xlink:actuate xlink:arcrole xlink:role xlink:show xlink:title xlink:type".split(" ").forEach(function (e) {
      var t = e.replace(Ml, Bl);
      he[t] = new ke(t, 1, !1, e, "http://www.w3.org/1999/xlink", !1, !1);
    });
    ["xml:base", "xml:lang", "xml:space"].forEach(function (e) {
      var t = e.replace(Ml, Bl);
      he[t] = new ke(t, 1, !1, e, "http://www.w3.org/XML/1998/namespace", !1, !1);
    });
    ["tabIndex", "crossOrigin"].forEach(function (e) {
      he[e] = new ke(e, 1, !1, e.toLowerCase(), null, !1, !1);
    });
    he.xlinkHref = new ke("xlinkHref", 1, !1, "xlink:href", "http://www.w3.org/1999/xlink", !0, !1);
    ["src", "href", "action", "formAction"].forEach(function (e) {
      he[e] = new ke(e, 1, !1, e.toLowerCase(), null, !0, !0);
    });
    function Nl(e, t, n, r) {
      var i = he.hasOwnProperty(t) ? he[t] : null;
      (i !== null
        ? i.type !== 0
        : r || !(2 < t.length) || (t[0] !== "o" && t[0] !== "O") || (t[1] !== "n" && t[1] !== "N")) &&
        (uh(t, n, i, r) && (n = null),
        r || i === null
          ? lh(t) && (n === null ? e.removeAttribute(t) : e.setAttribute(t, "" + n))
          : i.mustUseProperty
            ? (e[i.propertyName] = n === null ? (i.type === 3 ? !1 : "") : n)
            : ((t = i.attributeName),
              (r = i.attributeNamespace),
              n === null
                ? e.removeAttribute(t)
                : ((i = i.type),
                  (n = i === 3 || (i === 4 && n === !0) ? "" : "" + n),
                  r ? e.setAttributeNS(r, t, n) : e.setAttribute(t, n))));
    }
    var Dt = ah.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED,
      go = Symbol.for("react.element"),
      rr = Symbol.for("react.portal"),
      ir = Symbol.for("react.fragment"),
      Dl = Symbol.for("react.strict_mode"),
      zs = Symbol.for("react.profiler"),
      Jd = Symbol.for("react.provider"),
      qd = Symbol.for("react.context"),
      Wl = Symbol.for("react.forward_ref"),
      Gs = Symbol.for("react.suspense"),
      Us = Symbol.for("react.suspense_list"),
      Ol = Symbol.for("react.memo"),
      Jt = Symbol.for("react.lazy");
    Symbol.for("react.scope");
    Symbol.for("react.debug_trace_mode");
    var Xd = Symbol.for("react.offscreen");
    Symbol.for("react.legacy_hidden");
    Symbol.for("react.cache");
    Symbol.for("react.tracing_marker");
    var Vu = Symbol.iterator;
    function Yr(e) {
      return e === null || typeof e != "object"
        ? null
        : ((e = (Vu && e[Vu]) || e["@@iterator"]), typeof e == "function" ? e : null);
    }
    var ne = Object.assign,
      vs;
    function ri(e) {
      if (vs === void 0)
        try {
          throw Error();
        } catch (n) {
          var t = n.stack.trim().match(/\n( *(at )?)/);
          vs = (t && t[1]) || "";
        }
      return (
        `
` +
        vs +
        e
      );
    }
    var As = !1;
    function bs(e, t) {
      if (!e || As) return "";
      As = !0;
      var n = Error.prepareStackTrace;
      Error.prepareStackTrace = void 0;
      try {
        if (t)
          if (
            ((t = function () {
              throw Error();
            }),
            Object.defineProperty(t.prototype, "props", {
              set: function () {
                throw Error();
              },
            }),
            typeof Reflect == "object" && Reflect.construct)
          ) {
            try {
              Reflect.construct(t, []);
            } catch (h) {
              var r = h;
            }
            Reflect.construct(e, [], t);
          } else {
            try {
              t.call();
            } catch (h) {
              r = h;
            }
            e.call(t.prototype);
          }
        else {
          try {
            throw Error();
          } catch (h) {
            r = h;
          }
          e();
        }
      } catch (h) {
        if (h && r && typeof h.stack == "string") {
          for (
            var i = h.stack.split(`
`),
              o = r.stack.split(`
`),
              s = i.length - 1,
              l = o.length - 1;
            1 <= s && 0 <= l && i[s] !== o[l];
          )
            l--;
          for (; 1 <= s && 0 <= l; s--, l--)
            if (i[s] !== o[l]) {
              if (s !== 1 || l !== 1)
                do
                  if ((s--, l--, 0 > l || i[s] !== o[l])) {
                    var c =
                      `
` + i[s].replace(" at new ", " at ");
                    return (
                      e.displayName && c.includes("<anonymous>") && (c = c.replace("<anonymous>", e.displayName)),
                      c
                    );
                  }
                while (1 <= s && 0 <= l);
              break;
            }
        }
      } finally {
        ((As = !1), (Error.prepareStackTrace = n));
      }
      return (e = e ? e.displayName || e.name : "") ? ri(e) : "";
    }
    function dh(e) {
      switch (e.tag) {
        case 5:
          return ri(e.type);
        case 16:
          return ri("Lazy");
        case 13:
          return ri("Suspense");
        case 19:
          return ri("SuspenseList");
        case 0:
        case 2:
        case 15:
          return ((e = bs(e.type, !1)), e);
        case 11:
          return ((e = bs(e.type.render, !1)), e);
        case 1:
          return ((e = bs(e.type, !0)), e);
        default:
          return "";
      }
    }
    function js(e) {
      if (e == null) return null;
      if (typeof e == "function") return e.displayName || e.name || null;
      if (typeof e == "string") return e;
      switch (e) {
        case ir:
          return "Fragment";
        case rr:
          return "Portal";
        case zs:
          return "Profiler";
        case Dl:
          return "StrictMode";
        case Gs:
          return "Suspense";
        case Us:
          return "SuspenseList";
      }
      if (typeof e == "object")
        switch (e.$$typeof) {
          case qd:
            return (e.displayName || "Context") + ".Consumer";
          case Jd:
            return (e._context.displayName || "Context") + ".Provider";
          case Wl:
            var t = e.render;
            return (
              (e = e.displayName),
              e || ((e = t.displayName || t.name || ""), (e = e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef")),
              e
            );
          case Ol:
            return ((t = e.displayName || null), t !== null ? t : js(e.type) || "Memo");
          case Jt:
            ((t = e._payload), (e = e._init));
            try {
              return js(e(t));
            } catch {}
        }
      return null;
    }
    function fh(e) {
      var t = e.type;
      switch (e.tag) {
        case 24:
          return "Cache";
        case 9:
          return (t.displayName || "Context") + ".Consumer";
        case 10:
          return (t._context.displayName || "Context") + ".Provider";
        case 18:
          return "DehydratedFragment";
        case 11:
          return (
            (e = t.render),
            (e = e.displayName || e.name || ""),
            t.displayName || (e !== "" ? "ForwardRef(" + e + ")" : "ForwardRef")
          );
        case 7:
          return "Fragment";
        case 5:
          return t;
        case 4:
          return "Portal";
        case 3:
          return "Root";
        case 6:
          return "Text";
        case 16:
          return js(t);
        case 8:
          return t === Dl ? "StrictMode" : "Mode";
        case 22:
          return "Offscreen";
        case 12:
          return "Profiler";
        case 21:
          return "Scope";
        case 13:
          return "Suspense";
        case 19:
          return "SuspenseList";
        case 25:
          return "TracingMarker";
        case 1:
        case 0:
        case 17:
        case 2:
        case 14:
        case 15:
          if (typeof t == "function") return t.displayName || t.name || null;
          if (typeof t == "string") return t;
      }
      return null;
    }
    function dn(e) {
      switch (typeof e) {
        case "boolean":
        case "number":
        case "string":
        case "undefined":
          return e;
        case "object":
          return e;
        default:
          return "";
      }
    }
    function Zd(e) {
      var t = e.type;
      return (e = e.nodeName) && e.toLowerCase() === "input" && (t === "checkbox" || t === "radio");
    }
    function ph(e) {
      var t = Zd(e) ? "checked" : "value",
        n = Object.getOwnPropertyDescriptor(e.constructor.prototype, t),
        r = "" + e[t];
      if (!e.hasOwnProperty(t) && typeof n < "u" && typeof n.get == "function" && typeof n.set == "function") {
        var i = n.get,
          o = n.set;
        return (
          Object.defineProperty(e, t, {
            configurable: !0,
            get: function () {
              return i.call(this);
            },
            set: function (s) {
              ((r = "" + s), o.call(this, s));
            },
          }),
          Object.defineProperty(e, t, { enumerable: n.enumerable }),
          {
            getValue: function () {
              return r;
            },
            setValue: function (s) {
              r = "" + s;
            },
            stopTracking: function () {
              ((e._valueTracker = null), delete e[t]);
            },
          }
        );
      }
    }
    function mo(e) {
      e._valueTracker || (e._valueTracker = ph(e));
    }
    function e0(e) {
      if (!e) return !1;
      var t = e._valueTracker;
      if (!t) return !0;
      var n = t.getValue(),
        r = "";
      return (e && (r = Zd(e) ? (e.checked ? "true" : "false") : e.value), (e = r), e !== n ? (t.setValue(e), !0) : !1);
    }
    function jo(e) {
      if (((e = e || (typeof document < "u" ? document : void 0)), typeof e > "u")) return null;
      try {
        return e.activeElement || e.body;
      } catch {
        return e.body;
      }
    }
    function Vs(e, t) {
      var n = t.checked;
      return ne({}, t, {
        defaultChecked: void 0,
        defaultValue: void 0,
        value: void 0,
        checked: n ?? e._wrapperState.initialChecked,
      });
    }
    function $u(e, t) {
      var n = t.defaultValue == null ? "" : t.defaultValue,
        r = t.checked != null ? t.checked : t.defaultChecked;
      ((n = dn(t.value != null ? t.value : n)),
        (e._wrapperState = {
          initialChecked: r,
          initialValue: n,
          controlled: t.type === "checkbox" || t.type === "radio" ? t.checked != null : t.value != null,
        }));
    }
    function t0(e, t) {
      ((t = t.checked), t != null && Nl(e, "checked", t, !1));
    }
    function $s(e, t) {
      t0(e, t);
      var n = dn(t.value),
        r = t.type;
      if (n != null)
        r === "number"
          ? ((n === 0 && e.value === "") || e.value != n) && (e.value = "" + n)
          : e.value !== "" + n && (e.value = "" + n);
      else if (r === "submit" || r === "reset") {
        e.removeAttribute("value");
        return;
      }
      (t.hasOwnProperty("value")
        ? Qs(e, t.type, n)
        : t.hasOwnProperty("defaultValue") && Qs(e, t.type, dn(t.defaultValue)),
        t.checked == null && t.defaultChecked != null && (e.defaultChecked = !!t.defaultChecked));
    }
    function Qu(e, t, n) {
      if (t.hasOwnProperty("value") || t.hasOwnProperty("defaultValue")) {
        var r = t.type;
        if (!((r !== "submit" && r !== "reset") || (t.value !== void 0 && t.value !== null))) return;
        ((t = "" + e._wrapperState.initialValue), n || t === e.value || (e.value = t), (e.defaultValue = t));
      }
      ((n = e.name),
        n !== "" && (e.name = ""),
        (e.defaultChecked = !!e._wrapperState.initialChecked),
        n !== "" && (e.name = n));
    }
    function Qs(e, t, n) {
      (t !== "number" || jo(e.ownerDocument) !== e) &&
        (n == null
          ? (e.defaultValue = "" + e._wrapperState.initialValue)
          : e.defaultValue !== "" + n && (e.defaultValue = "" + n));
    }
    var ii = Array.isArray;
    function gr(e, t, n, r) {
      if (((e = e.options), t)) {
        t = {};
        for (var i = 0; i < n.length; i++) t["$" + n[i]] = !0;
        for (n = 0; n < e.length; n++)
          ((i = t.hasOwnProperty("$" + e[n].value)),
            e[n].selected !== i && (e[n].selected = i),
            i && r && (e[n].defaultSelected = !0));
      } else {
        for (n = "" + dn(n), t = null, i = 0; i < e.length; i++) {
          if (e[i].value === n) {
            ((e[i].selected = !0), r && (e[i].defaultSelected = !0));
            return;
          }
          t !== null || e[i].disabled || (t = e[i]);
        }
        t !== null && (t.selected = !0);
      }
    }
    function Ks(e, t) {
      if (t.dangerouslySetInnerHTML != null) throw Error(P(91));
      return ne({}, t, { value: void 0, defaultValue: void 0, children: "" + e._wrapperState.initialValue });
    }
    function Ku(e, t) {
      var n = t.value;
      if (n == null) {
        if (((n = t.children), (t = t.defaultValue), n != null)) {
          if (t != null) throw Error(P(92));
          if (ii(n)) {
            if (1 < n.length) throw Error(P(93));
            n = n[0];
          }
          t = n;
        }
        (t == null && (t = ""), (n = t));
      }
      e._wrapperState = { initialValue: dn(n) };
    }
    function n0(e, t) {
      var n = dn(t.value),
        r = dn(t.defaultValue);
      (n != null &&
        ((n = "" + n),
        n !== e.value && (e.value = n),
        t.defaultValue == null && e.defaultValue !== n && (e.defaultValue = n)),
        r != null && (e.defaultValue = "" + r));
    }
    function Yu(e) {
      var t = e.textContent;
      t === e._wrapperState.initialValue && t !== "" && t !== null && (e.value = t);
    }
    function r0(e) {
      switch (e) {
        case "svg":
          return "http://www.w3.org/2000/svg";
        case "math":
          return "http://www.w3.org/1998/Math/MathML";
        default:
          return "http://www.w3.org/1999/xhtml";
      }
    }
    function Ys(e, t) {
      return e == null || e === "http://www.w3.org/1999/xhtml"
        ? r0(t)
        : e === "http://www.w3.org/2000/svg" && t === "foreignObject"
          ? "http://www.w3.org/1999/xhtml"
          : e;
    }
    var yo,
      i0 = (function (e) {
        return typeof MSApp < "u" && MSApp.execUnsafeLocalFunction
          ? function (t, n, r, i) {
              MSApp.execUnsafeLocalFunction(function () {
                return e(t, n, r, i);
              });
            }
          : e;
      })(function (e, t) {
        if (e.namespaceURI !== "http://www.w3.org/2000/svg" || "innerHTML" in e) e.innerHTML = t;
        else {
          for (
            yo = yo || document.createElement("div"),
              yo.innerHTML = "<svg>" + t.valueOf().toString() + "</svg>",
              t = yo.firstChild;
            e.firstChild;
          )
            e.removeChild(e.firstChild);
          for (; t.firstChild;) e.appendChild(t.firstChild);
        }
      });
    function yi(e, t) {
      if (t) {
        var n = e.firstChild;
        if (n && n === e.lastChild && n.nodeType === 3) {
          n.nodeValue = t;
          return;
        }
      }
      e.textContent = t;
    }
    var si = {
        animationIterationCount: !0,
        aspectRatio: !0,
        borderImageOutset: !0,
        borderImageSlice: !0,
        borderImageWidth: !0,
        boxFlex: !0,
        boxFlexGroup: !0,
        boxOrdinalGroup: !0,
        columnCount: !0,
        columns: !0,
        flex: !0,
        flexGrow: !0,
        flexPositive: !0,
        flexShrink: !0,
        flexNegative: !0,
        flexOrder: !0,
        gridArea: !0,
        gridRow: !0,
        gridRowEnd: !0,
        gridRowSpan: !0,
        gridRowStart: !0,
        gridColumn: !0,
        gridColumnEnd: !0,
        gridColumnSpan: !0,
        gridColumnStart: !0,
        fontWeight: !0,
        lineClamp: !0,
        lineHeight: !0,
        opacity: !0,
        order: !0,
        orphans: !0,
        tabSize: !0,
        widows: !0,
        zIndex: !0,
        zoom: !0,
        fillOpacity: !0,
        floodOpacity: !0,
        stopOpacity: !0,
        strokeDasharray: !0,
        strokeDashoffset: !0,
        strokeMiterlimit: !0,
        strokeOpacity: !0,
        strokeWidth: !0,
      },
      hh = ["Webkit", "ms", "Moz", "O"];
    Object.keys(si).forEach(function (e) {
      hh.forEach(function (t) {
        ((t = t + e.charAt(0).toUpperCase() + e.substring(1)), (si[t] = si[e]));
      });
    });
    function o0(e, t, n) {
      return t == null || typeof t == "boolean" || t === ""
        ? ""
        : n || typeof t != "number" || t === 0 || (si.hasOwnProperty(e) && si[e])
          ? ("" + t).trim()
          : t + "px";
    }
    function a0(e, t) {
      e = e.style;
      for (var n in t)
        if (t.hasOwnProperty(n)) {
          var r = n.indexOf("--") === 0,
            i = o0(n, t[n], r);
          (n === "float" && (n = "cssFloat"), r ? e.setProperty(n, i) : (e[n] = i));
        }
    }
    var gh = ne(
      { menuitem: !0 },
      {
        area: !0,
        base: !0,
        br: !0,
        col: !0,
        embed: !0,
        hr: !0,
        img: !0,
        input: !0,
        keygen: !0,
        link: !0,
        meta: !0,
        param: !0,
        source: !0,
        track: !0,
        wbr: !0,
      },
    );
    function Js(e, t) {
      if (t) {
        if (gh[e] && (t.children != null || t.dangerouslySetInnerHTML != null)) throw Error(P(137, e));
        if (t.dangerouslySetInnerHTML != null) {
          if (t.children != null) throw Error(P(60));
          if (typeof t.dangerouslySetInnerHTML != "object" || !("__html" in t.dangerouslySetInnerHTML))
            throw Error(P(61));
        }
        if (t.style != null && typeof t.style != "object") throw Error(P(62));
      }
    }
    function qs(e, t) {
      if (e.indexOf("-") === -1) return typeof t.is == "string";
      switch (e) {
        case "annotation-xml":
        case "color-profile":
        case "font-face":
        case "font-face-src":
        case "font-face-uri":
        case "font-face-format":
        case "font-face-name":
        case "missing-glyph":
          return !1;
        default:
          return !0;
      }
    }
    var Xs = null;
    function Fl(e) {
      return (
        (e = e.target || e.srcElement || window),
        e.correspondingUseElement && (e = e.correspondingUseElement),
        e.nodeType === 3 ? e.parentNode : e
      );
    }
    var Zs = null,
      mr = null,
      yr = null;
    function Ju(e) {
      if ((e = Di(e))) {
        if (typeof Zs != "function") throw Error(P(280));
        var t = e.stateNode;
        t && ((t = va(t)), Zs(e.stateNode, e.type, t));
      }
    }
    function s0(e) {
      mr ? (yr ? yr.push(e) : (yr = [e])) : (mr = e);
    }
    function l0() {
      if (mr) {
        var e = mr,
          t = yr;
        if (((yr = mr = null), Ju(e), t)) for (e = 0; e < t.length; e++) Ju(t[e]);
      }
    }
    function c0(e, t) {
      return e(t);
    }
    function u0() {}
    var Cs = !1;
    function d0(e, t, n) {
      if (Cs) return e(t, n);
      Cs = !0;
      try {
        return c0(e, t, n);
      } finally {
        ((Cs = !1), (mr !== null || yr !== null) && (u0(), l0()));
      }
    }
    function vi(e, t) {
      var n = e.stateNode;
      if (n === null) return null;
      var r = va(n);
      if (r === null) return null;
      n = r[t];
      e: switch (t) {
        case "onClick":
        case "onClickCapture":
        case "onDoubleClick":
        case "onDoubleClickCapture":
        case "onMouseDown":
        case "onMouseDownCapture":
        case "onMouseMove":
        case "onMouseMoveCapture":
        case "onMouseUp":
        case "onMouseUpCapture":
        case "onMouseEnter":
          ((r = !r.disabled) ||
            ((e = e.type), (r = !(e === "button" || e === "input" || e === "select" || e === "textarea"))),
            (e = !r));
          break e;
        default:
          e = !1;
      }
      if (e) return null;
      if (n && typeof n != "function") throw Error(P(231, t, typeof n));
      return n;
    }
    var el = !1;
    if (Rt)
      try {
        ((tr = {}),
          Object.defineProperty(tr, "passive", {
            get: function () {
              el = !0;
            },
          }),
          window.addEventListener("test", tr, tr),
          window.removeEventListener("test", tr, tr));
      } catch {
        el = !1;
      }
    var tr;
    function mh(e, t, n, r, i, o, s, l, c) {
      var h = Array.prototype.slice.call(arguments, 3);
      try {
        t.apply(n, h);
      } catch (v) {
        this.onError(v);
      }
    }
    var li = !1,
      Vo = null,
      $o = !1,
      tl = null,
      yh = {
        onError: function (e) {
          ((li = !0), (Vo = e));
        },
      };
    function vh(e, t, n, r, i, o, s, l, c) {
      ((li = !1), (Vo = null), mh.apply(yh, arguments));
    }
    function Ah(e, t, n, r, i, o, s, l, c) {
      if ((vh.apply(this, arguments), li)) {
        if (li) {
          var h = Vo;
          ((li = !1), (Vo = null));
        } else throw Error(P(198));
        $o || (($o = !0), (tl = h));
      }
    }
    function _n(e) {
      var t = e,
        n = e;
      if (e.alternate) for (; t.return;) t = t.return;
      else {
        e = t;
        do ((t = e), t.flags & 4098 && (n = t.return), (e = t.return));
        while (e);
      }
      return t.tag === 3 ? n : null;
    }
    function f0(e) {
      if (e.tag === 13) {
        var t = e.memoizedState;
        if ((t === null && ((e = e.alternate), e !== null && (t = e.memoizedState)), t !== null)) return t.dehydrated;
      }
      return null;
    }
    function qu(e) {
      if (_n(e) !== e) throw Error(P(188));
    }
    function bh(e) {
      var t = e.alternate;
      if (!t) {
        if (((t = _n(e)), t === null)) throw Error(P(188));
        return t !== e ? null : e;
      }
      for (var n = e, r = t; ;) {
        var i = n.return;
        if (i === null) break;
        var o = i.alternate;
        if (o === null) {
          if (((r = i.return), r !== null)) {
            n = r;
            continue;
          }
          break;
        }
        if (i.child === o.child) {
          for (o = i.child; o;) {
            if (o === n) return (qu(i), e);
            if (o === r) return (qu(i), t);
            o = o.sibling;
          }
          throw Error(P(188));
        }
        if (n.return !== r.return) ((n = i), (r = o));
        else {
          for (var s = !1, l = i.child; l;) {
            if (l === n) {
              ((s = !0), (n = i), (r = o));
              break;
            }
            if (l === r) {
              ((s = !0), (r = i), (n = o));
              break;
            }
            l = l.sibling;
          }
          if (!s) {
            for (l = o.child; l;) {
              if (l === n) {
                ((s = !0), (n = o), (r = i));
                break;
              }
              if (l === r) {
                ((s = !0), (r = o), (n = i));
                break;
              }
              l = l.sibling;
            }
            if (!s) throw Error(P(189));
          }
        }
        if (n.alternate !== r) throw Error(P(190));
      }
      if (n.tag !== 3) throw Error(P(188));
      return n.stateNode.current === n ? e : t;
    }
    function p0(e) {
      return ((e = bh(e)), e !== null ? h0(e) : null);
    }
    function h0(e) {
      if (e.tag === 5 || e.tag === 6) return e;
      for (e = e.child; e !== null;) {
        var t = h0(e);
        if (t !== null) return t;
        e = e.sibling;
      }
      return null;
    }
    var g0 = He.unstable_scheduleCallback,
      Xu = He.unstable_cancelCallback,
      Ch = He.unstable_shouldYield,
      Sh = He.unstable_requestPaint,
      oe = He.unstable_now,
      wh = He.unstable_getCurrentPriorityLevel,
      Hl = He.unstable_ImmediatePriority,
      m0 = He.unstable_UserBlockingPriority,
      Qo = He.unstable_NormalPriority,
      Ph = He.unstable_LowPriority,
      y0 = He.unstable_IdlePriority,
      ha = null,
      bt = null;
    function kh(e) {
      if (bt && typeof bt.onCommitFiberRoot == "function")
        try {
          bt.onCommitFiberRoot(ha, e, void 0, (e.current.flags & 128) === 128);
        } catch {}
    }
    var ot = Math.clz32 ? Math.clz32 : Ih,
      Th = Math.log,
      Eh = Math.LN2;
    function Ih(e) {
      return ((e >>>= 0), e === 0 ? 32 : (31 - ((Th(e) / Eh) | 0)) | 0);
    }
    var vo = 64,
      Ao = 4194304;
    function oi(e) {
      switch (e & -e) {
        case 1:
          return 1;
        case 2:
          return 2;
        case 4:
          return 4;
        case 8:
          return 8;
        case 16:
          return 16;
        case 32:
          return 32;
        case 64:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return e & 4194240;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
        case 67108864:
          return e & 130023424;
        case 134217728:
          return 134217728;
        case 268435456:
          return 268435456;
        case 536870912:
          return 536870912;
        case 1073741824:
          return 1073741824;
        default:
          return e;
      }
    }
    function Ko(e, t) {
      var n = e.pendingLanes;
      if (n === 0) return 0;
      var r = 0,
        i = e.suspendedLanes,
        o = e.pingedLanes,
        s = n & 268435455;
      if (s !== 0) {
        var l = s & ~i;
        l !== 0 ? (r = oi(l)) : ((o &= s), o !== 0 && (r = oi(o)));
      } else ((s = n & ~i), s !== 0 ? (r = oi(s)) : o !== 0 && (r = oi(o)));
      if (r === 0) return 0;
      if (t !== 0 && t !== r && !(t & i) && ((i = r & -r), (o = t & -t), i >= o || (i === 16 && (o & 4194240) !== 0)))
        return t;
      if ((r & 4 && (r |= n & 16), (t = e.entangledLanes), t !== 0))
        for (e = e.entanglements, t &= r; 0 < t;) ((n = 31 - ot(t)), (i = 1 << n), (r |= e[n]), (t &= ~i));
      return r;
    }
    function xh(e, t) {
      switch (e) {
        case 1:
        case 2:
        case 4:
          return t + 250;
        case 8:
        case 16:
        case 32:
        case 64:
        case 128:
        case 256:
        case 512:
        case 1024:
        case 2048:
        case 4096:
        case 8192:
        case 16384:
        case 32768:
        case 65536:
        case 131072:
        case 262144:
        case 524288:
        case 1048576:
        case 2097152:
          return t + 5e3;
        case 4194304:
        case 8388608:
        case 16777216:
        case 33554432:
        case 67108864:
          return -1;
        case 134217728:
        case 268435456:
        case 536870912:
        case 1073741824:
          return -1;
        default:
          return -1;
      }
    }
    function Lh(e, t) {
      for (var n = e.suspendedLanes, r = e.pingedLanes, i = e.expirationTimes, o = e.pendingLanes; 0 < o;) {
        var s = 31 - ot(o),
          l = 1 << s,
          c = i[s];
        (c === -1 ? (!(l & n) || l & r) && (i[s] = xh(l, t)) : c <= t && (e.expiredLanes |= l), (o &= ~l));
      }
    }
    function nl(e) {
      return ((e = e.pendingLanes & -1073741825), e !== 0 ? e : e & 1073741824 ? 1073741824 : 0);
    }
    function v0() {
      var e = vo;
      return ((vo <<= 1), !(vo & 4194240) && (vo = 64), e);
    }
    function Ss(e) {
      for (var t = [], n = 0; 31 > n; n++) t.push(e);
      return t;
    }
    function Bi(e, t, n) {
      ((e.pendingLanes |= t),
        t !== 536870912 && ((e.suspendedLanes = 0), (e.pingedLanes = 0)),
        (e = e.eventTimes),
        (t = 31 - ot(t)),
        (e[t] = n));
    }
    function Rh(e, t) {
      var n = e.pendingLanes & ~t;
      ((e.pendingLanes = t),
        (e.suspendedLanes = 0),
        (e.pingedLanes = 0),
        (e.expiredLanes &= t),
        (e.mutableReadLanes &= t),
        (e.entangledLanes &= t),
        (t = e.entanglements));
      var r = e.eventTimes;
      for (e = e.expirationTimes; 0 < n;) {
        var i = 31 - ot(n),
          o = 1 << i;
        ((t[i] = 0), (r[i] = -1), (e[i] = -1), (n &= ~o));
      }
    }
    function _l(e, t) {
      var n = (e.entangledLanes |= t);
      for (e = e.entanglements; n;) {
        var r = 31 - ot(n),
          i = 1 << r;
        ((i & t) | (e[r] & t) && (e[r] |= t), (n &= ~i));
      }
    }
    var G = 0;
    function A0(e) {
      return ((e &= -e), 1 < e ? (4 < e ? (e & 268435455 ? 16 : 536870912) : 4) : 1);
    }
    var b0,
      zl,
      C0,
      S0,
      w0,
      rl = !1,
      bo = [],
      nn = null,
      rn = null,
      on = null,
      Ai = new Map(),
      bi = new Map(),
      Xt = [],
      Mh =
        "mousedown mouseup touchcancel touchend touchstart auxclick dblclick pointercancel pointerdown pointerup dragend dragstart drop compositionend compositionstart keydown keypress keyup input textInput copy cut paste click change contextmenu reset submit".split(
          " ",
        );
    function Zu(e, t) {
      switch (e) {
        case "focusin":
        case "focusout":
          nn = null;
          break;
        case "dragenter":
        case "dragleave":
          rn = null;
          break;
        case "mouseover":
        case "mouseout":
          on = null;
          break;
        case "pointerover":
        case "pointerout":
          Ai.delete(t.pointerId);
          break;
        case "gotpointercapture":
        case "lostpointercapture":
          bi.delete(t.pointerId);
      }
    }
    function Jr(e, t, n, r, i, o) {
      return e === null || e.nativeEvent !== o
        ? ((e = { blockedOn: t, domEventName: n, eventSystemFlags: r, nativeEvent: o, targetContainers: [i] }),
          t !== null && ((t = Di(t)), t !== null && zl(t)),
          e)
        : ((e.eventSystemFlags |= r), (t = e.targetContainers), i !== null && t.indexOf(i) === -1 && t.push(i), e);
    }
    function Bh(e, t, n, r, i) {
      switch (t) {
        case "focusin":
          return ((nn = Jr(nn, e, t, n, r, i)), !0);
        case "dragenter":
          return ((rn = Jr(rn, e, t, n, r, i)), !0);
        case "mouseover":
          return ((on = Jr(on, e, t, n, r, i)), !0);
        case "pointerover":
          var o = i.pointerId;
          return (Ai.set(o, Jr(Ai.get(o) || null, e, t, n, r, i)), !0);
        case "gotpointercapture":
          return ((o = i.pointerId), bi.set(o, Jr(bi.get(o) || null, e, t, n, r, i)), !0);
      }
      return !1;
    }
    function P0(e) {
      var t = xn(e.target);
      if (t !== null) {
        var n = _n(t);
        if (n !== null) {
          if (((t = n.tag), t === 13)) {
            if (((t = f0(n)), t !== null)) {
              ((e.blockedOn = t),
                w0(e.priority, function () {
                  C0(n);
                }));
              return;
            }
          } else if (t === 3 && n.stateNode.current.memoizedState.isDehydrated) {
            e.blockedOn = n.tag === 3 ? n.stateNode.containerInfo : null;
            return;
          }
        }
      }
      e.blockedOn = null;
    }
    function No(e) {
      if (e.blockedOn !== null) return !1;
      for (var t = e.targetContainers; 0 < t.length;) {
        var n = il(e.domEventName, e.eventSystemFlags, t[0], e.nativeEvent);
        if (n === null) {
          n = e.nativeEvent;
          var r = new n.constructor(n.type, n);
          ((Xs = r), n.target.dispatchEvent(r), (Xs = null));
        } else return ((t = Di(n)), t !== null && zl(t), (e.blockedOn = n), !1);
        t.shift();
      }
      return !0;
    }
    function ed(e, t, n) {
      No(e) && n.delete(t);
    }
    function Nh() {
      ((rl = !1),
        nn !== null && No(nn) && (nn = null),
        rn !== null && No(rn) && (rn = null),
        on !== null && No(on) && (on = null),
        Ai.forEach(ed),
        bi.forEach(ed));
    }
    function qr(e, t) {
      e.blockedOn === t &&
        ((e.blockedOn = null), rl || ((rl = !0), He.unstable_scheduleCallback(He.unstable_NormalPriority, Nh)));
    }
    function Ci(e) {
      function t(i) {
        return qr(i, e);
      }
      if (0 < bo.length) {
        qr(bo[0], e);
        for (var n = 1; n < bo.length; n++) {
          var r = bo[n];
          r.blockedOn === e && (r.blockedOn = null);
        }
      }
      for (
        nn !== null && qr(nn, e),
          rn !== null && qr(rn, e),
          on !== null && qr(on, e),
          Ai.forEach(t),
          bi.forEach(t),
          n = 0;
        n < Xt.length;
        n++
      )
        ((r = Xt[n]), r.blockedOn === e && (r.blockedOn = null));
      for (; 0 < Xt.length && ((n = Xt[0]), n.blockedOn === null);) (P0(n), n.blockedOn === null && Xt.shift());
    }
    var vr = Dt.ReactCurrentBatchConfig,
      Yo = !0;
    function Dh(e, t, n, r) {
      var i = G,
        o = vr.transition;
      vr.transition = null;
      try {
        ((G = 1), Gl(e, t, n, r));
      } finally {
        ((G = i), (vr.transition = o));
      }
    }
    function Wh(e, t, n, r) {
      var i = G,
        o = vr.transition;
      vr.transition = null;
      try {
        ((G = 4), Gl(e, t, n, r));
      } finally {
        ((G = i), (vr.transition = o));
      }
    }
    function Gl(e, t, n, r) {
      if (Yo) {
        var i = il(e, t, n, r);
        if (i === null) (xs(e, t, r, Jo, n), Zu(e, r));
        else if (Bh(i, e, t, n, r)) r.stopPropagation();
        else if ((Zu(e, r), t & 4 && -1 < Mh.indexOf(e))) {
          for (; i !== null;) {
            var o = Di(i);
            if ((o !== null && b0(o), (o = il(e, t, n, r)), o === null && xs(e, t, r, Jo, n), o === i)) break;
            i = o;
          }
          i !== null && r.stopPropagation();
        } else xs(e, t, r, null, n);
      }
    }
    var Jo = null;
    function il(e, t, n, r) {
      if (((Jo = null), (e = Fl(r)), (e = xn(e)), e !== null))
        if (((t = _n(e)), t === null)) e = null;
        else if (((n = t.tag), n === 13)) {
          if (((e = f0(t)), e !== null)) return e;
          e = null;
        } else if (n === 3) {
          if (t.stateNode.current.memoizedState.isDehydrated) return t.tag === 3 ? t.stateNode.containerInfo : null;
          e = null;
        } else t !== e && (e = null);
      return ((Jo = e), null);
    }
    function k0(e) {
      switch (e) {
        case "cancel":
        case "click":
        case "close":
        case "contextmenu":
        case "copy":
        case "cut":
        case "auxclick":
        case "dblclick":
        case "dragend":
        case "dragstart":
        case "drop":
        case "focusin":
        case "focusout":
        case "input":
        case "invalid":
        case "keydown":
        case "keypress":
        case "keyup":
        case "mousedown":
        case "mouseup":
        case "paste":
        case "pause":
        case "play":
        case "pointercancel":
        case "pointerdown":
        case "pointerup":
        case "ratechange":
        case "reset":
        case "resize":
        case "seeked":
        case "submit":
        case "touchcancel":
        case "touchend":
        case "touchstart":
        case "volumechange":
        case "change":
        case "selectionchange":
        case "textInput":
        case "compositionstart":
        case "compositionend":
        case "compositionupdate":
        case "beforeblur":
        case "afterblur":
        case "beforeinput":
        case "blur":
        case "fullscreenchange":
        case "focus":
        case "hashchange":
        case "popstate":
        case "select":
        case "selectstart":
          return 1;
        case "drag":
        case "dragenter":
        case "dragexit":
        case "dragleave":
        case "dragover":
        case "mousemove":
        case "mouseout":
        case "mouseover":
        case "pointermove":
        case "pointerout":
        case "pointerover":
        case "scroll":
        case "toggle":
        case "touchmove":
        case "wheel":
        case "mouseenter":
        case "mouseleave":
        case "pointerenter":
        case "pointerleave":
          return 4;
        case "message":
          switch (wh()) {
            case Hl:
              return 1;
            case m0:
              return 4;
            case Qo:
            case Ph:
              return 16;
            case y0:
              return 536870912;
            default:
              return 16;
          }
        default:
          return 16;
      }
    }
    var en = null,
      Ul = null,
      Do = null;
    function T0() {
      if (Do) return Do;
      var e,
        t = Ul,
        n = t.length,
        r,
        i = "value" in en ? en.value : en.textContent,
        o = i.length;
      for (e = 0; e < n && t[e] === i[e]; e++);
      var s = n - e;
      for (r = 1; r <= s && t[n - r] === i[o - r]; r++);
      return (Do = i.slice(e, 1 < r ? 1 - r : void 0));
    }
    function Wo(e) {
      var t = e.keyCode;
      return (
        "charCode" in e ? ((e = e.charCode), e === 0 && t === 13 && (e = 13)) : (e = t),
        e === 10 && (e = 13),
        32 <= e || e === 13 ? e : 0
      );
    }
    function Co() {
      return !0;
    }
    function td() {
      return !1;
    }
    function _e(e) {
      function t(n, r, i, o, s) {
        ((this._reactName = n),
          (this._targetInst = i),
          (this.type = r),
          (this.nativeEvent = o),
          (this.target = s),
          (this.currentTarget = null));
        for (var l in e) e.hasOwnProperty(l) && ((n = e[l]), (this[l] = n ? n(o) : o[l]));
        return (
          (this.isDefaultPrevented = (o.defaultPrevented != null ? o.defaultPrevented : o.returnValue === !1)
            ? Co
            : td),
          (this.isPropagationStopped = td),
          this
        );
      }
      return (
        ne(t.prototype, {
          preventDefault: function () {
            this.defaultPrevented = !0;
            var n = this.nativeEvent;
            n &&
              (n.preventDefault ? n.preventDefault() : typeof n.returnValue != "unknown" && (n.returnValue = !1),
              (this.isDefaultPrevented = Co));
          },
          stopPropagation: function () {
            var n = this.nativeEvent;
            n &&
              (n.stopPropagation ? n.stopPropagation() : typeof n.cancelBubble != "unknown" && (n.cancelBubble = !0),
              (this.isPropagationStopped = Co));
          },
          persist: function () {},
          isPersistent: Co,
        }),
        t
      );
    }
    var Ir = {
        eventPhase: 0,
        bubbles: 0,
        cancelable: 0,
        timeStamp: function (e) {
          return e.timeStamp || Date.now();
        },
        defaultPrevented: 0,
        isTrusted: 0,
      },
      jl = _e(Ir),
      Ni = ne({}, Ir, { view: 0, detail: 0 }),
      Oh = _e(Ni),
      ws,
      Ps,
      Xr,
      ga = ne({}, Ni, {
        screenX: 0,
        screenY: 0,
        clientX: 0,
        clientY: 0,
        pageX: 0,
        pageY: 0,
        ctrlKey: 0,
        shiftKey: 0,
        altKey: 0,
        metaKey: 0,
        getModifierState: Vl,
        button: 0,
        buttons: 0,
        relatedTarget: function (e) {
          return e.relatedTarget === void 0
            ? e.fromElement === e.srcElement
              ? e.toElement
              : e.fromElement
            : e.relatedTarget;
        },
        movementX: function (e) {
          return "movementX" in e
            ? e.movementX
            : (e !== Xr &&
                (Xr && e.type === "mousemove"
                  ? ((ws = e.screenX - Xr.screenX), (Ps = e.screenY - Xr.screenY))
                  : (Ps = ws = 0),
                (Xr = e)),
              ws);
        },
        movementY: function (e) {
          return "movementY" in e ? e.movementY : Ps;
        },
      }),
      nd = _e(ga),
      Fh = ne({}, ga, { dataTransfer: 0 }),
      Hh = _e(Fh),
      _h = ne({}, Ni, { relatedTarget: 0 }),
      ks = _e(_h),
      zh = ne({}, Ir, { animationName: 0, elapsedTime: 0, pseudoElement: 0 }),
      Gh = _e(zh),
      Uh = ne({}, Ir, {
        clipboardData: function (e) {
          return "clipboardData" in e ? e.clipboardData : window.clipboardData;
        },
      }),
      jh = _e(Uh),
      Vh = ne({}, Ir, { data: 0 }),
      rd = _e(Vh),
      $h = {
        Esc: "Escape",
        Spacebar: " ",
        Left: "ArrowLeft",
        Up: "ArrowUp",
        Right: "ArrowRight",
        Down: "ArrowDown",
        Del: "Delete",
        Win: "OS",
        Menu: "ContextMenu",
        Apps: "ContextMenu",
        Scroll: "ScrollLock",
        MozPrintableKey: "Unidentified",
      },
      Qh = {
        8: "Backspace",
        9: "Tab",
        12: "Clear",
        13: "Enter",
        16: "Shift",
        17: "Control",
        18: "Alt",
        19: "Pause",
        20: "CapsLock",
        27: "Escape",
        32: " ",
        33: "PageUp",
        34: "PageDown",
        35: "End",
        36: "Home",
        37: "ArrowLeft",
        38: "ArrowUp",
        39: "ArrowRight",
        40: "ArrowDown",
        45: "Insert",
        46: "Delete",
        112: "F1",
        113: "F2",
        114: "F3",
        115: "F4",
        116: "F5",
        117: "F6",
        118: "F7",
        119: "F8",
        120: "F9",
        121: "F10",
        122: "F11",
        123: "F12",
        144: "NumLock",
        145: "ScrollLock",
        224: "Meta",
      },
      Kh = { Alt: "altKey", Control: "ctrlKey", Meta: "metaKey", Shift: "shiftKey" };
    function Yh(e) {
      var t = this.nativeEvent;
      return t.getModifierState ? t.getModifierState(e) : (e = Kh[e]) ? !!t[e] : !1;
    }
    function Vl() {
      return Yh;
    }
    var Jh = ne({}, Ni, {
        key: function (e) {
          if (e.key) {
            var t = $h[e.key] || e.key;
            if (t !== "Unidentified") return t;
          }
          return e.type === "keypress"
            ? ((e = Wo(e)), e === 13 ? "Enter" : String.fromCharCode(e))
            : e.type === "keydown" || e.type === "keyup"
              ? Qh[e.keyCode] || "Unidentified"
              : "";
        },
        code: 0,
        location: 0,
        ctrlKey: 0,
        shiftKey: 0,
        altKey: 0,
        metaKey: 0,
        repeat: 0,
        locale: 0,
        getModifierState: Vl,
        charCode: function (e) {
          return e.type === "keypress" ? Wo(e) : 0;
        },
        keyCode: function (e) {
          return e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
        },
        which: function (e) {
          return e.type === "keypress" ? Wo(e) : e.type === "keydown" || e.type === "keyup" ? e.keyCode : 0;
        },
      }),
      qh = _e(Jh),
      Xh = ne({}, ga, {
        pointerId: 0,
        width: 0,
        height: 0,
        pressure: 0,
        tangentialPressure: 0,
        tiltX: 0,
        tiltY: 0,
        twist: 0,
        pointerType: 0,
        isPrimary: 0,
      }),
      id = _e(Xh),
      Zh = ne({}, Ni, {
        touches: 0,
        targetTouches: 0,
        changedTouches: 0,
        altKey: 0,
        metaKey: 0,
        ctrlKey: 0,
        shiftKey: 0,
        getModifierState: Vl,
      }),
      eg = _e(Zh),
      tg = ne({}, Ir, { propertyName: 0, elapsedTime: 0, pseudoElement: 0 }),
      ng = _e(tg),
      rg = ne({}, ga, {
        deltaX: function (e) {
          return "deltaX" in e ? e.deltaX : "wheelDeltaX" in e ? -e.wheelDeltaX : 0;
        },
        deltaY: function (e) {
          return "deltaY" in e ? e.deltaY : "wheelDeltaY" in e ? -e.wheelDeltaY : "wheelDelta" in e ? -e.wheelDelta : 0;
        },
        deltaZ: 0,
        deltaMode: 0,
      }),
      ig = _e(rg),
      og = [9, 13, 27, 32],
      $l = Rt && "CompositionEvent" in window,
      ci = null;
    Rt && "documentMode" in document && (ci = document.documentMode);
    var ag = Rt && "TextEvent" in window && !ci,
      E0 = Rt && (!$l || (ci && 8 < ci && 11 >= ci)),
      od = " ",
      ad = !1;
    function I0(e, t) {
      switch (e) {
        case "keyup":
          return og.indexOf(t.keyCode) !== -1;
        case "keydown":
          return t.keyCode !== 229;
        case "keypress":
        case "mousedown":
        case "focusout":
          return !0;
        default:
          return !1;
      }
    }
    function x0(e) {
      return ((e = e.detail), typeof e == "object" && "data" in e ? e.data : null);
    }
    var or = !1;
    function sg(e, t) {
      switch (e) {
        case "compositionend":
          return x0(t);
        case "keypress":
          return t.which !== 32 ? null : ((ad = !0), od);
        case "textInput":
          return ((e = t.data), e === od && ad ? null : e);
        default:
          return null;
      }
    }
    function lg(e, t) {
      if (or)
        return e === "compositionend" || (!$l && I0(e, t)) ? ((e = T0()), (Do = Ul = en = null), (or = !1), e) : null;
      switch (e) {
        case "paste":
          return null;
        case "keypress":
          if (!(t.ctrlKey || t.altKey || t.metaKey) || (t.ctrlKey && t.altKey)) {
            if (t.char && 1 < t.char.length) return t.char;
            if (t.which) return String.fromCharCode(t.which);
          }
          return null;
        case "compositionend":
          return E0 && t.locale !== "ko" ? null : t.data;
        default:
          return null;
      }
    }
    var cg = {
      color: !0,
      date: !0,
      datetime: !0,
      "datetime-local": !0,
      email: !0,
      month: !0,
      number: !0,
      password: !0,
      range: !0,
      search: !0,
      tel: !0,
      text: !0,
      time: !0,
      url: !0,
      week: !0,
    };
    function sd(e) {
      var t = e && e.nodeName && e.nodeName.toLowerCase();
      return t === "input" ? !!cg[e.type] : t === "textarea";
    }
    function L0(e, t, n, r) {
      (s0(r),
        (t = qo(t, "onChange")),
        0 < t.length && ((n = new jl("onChange", "change", null, n, r)), e.push({ event: n, listeners: t })));
    }
    var ui = null,
      Si = null;
    function ug(e) {
      z0(e, 0);
    }
    function ma(e) {
      var t = lr(e);
      if (e0(t)) return e;
    }
    function dg(e, t) {
      if (e === "change") return t;
    }
    var R0 = !1;
    Rt &&
      (Rt
        ? ((wo = "oninput" in document),
          wo ||
            ((Ts = document.createElement("div")),
            Ts.setAttribute("oninput", "return;"),
            (wo = typeof Ts.oninput == "function")),
          (So = wo))
        : (So = !1),
      (R0 = So && (!document.documentMode || 9 < document.documentMode)));
    var So, wo, Ts;
    function ld() {
      ui && (ui.detachEvent("onpropertychange", M0), (Si = ui = null));
    }
    function M0(e) {
      if (e.propertyName === "value" && ma(Si)) {
        var t = [];
        (L0(t, Si, e, Fl(e)), d0(ug, t));
      }
    }
    function fg(e, t, n) {
      e === "focusin" ? (ld(), (ui = t), (Si = n), ui.attachEvent("onpropertychange", M0)) : e === "focusout" && ld();
    }
    function pg(e) {
      if (e === "selectionchange" || e === "keyup" || e === "keydown") return ma(Si);
    }
    function hg(e, t) {
      if (e === "click") return ma(t);
    }
    function gg(e, t) {
      if (e === "input" || e === "change") return ma(t);
    }
    function mg(e, t) {
      return (e === t && (e !== 0 || 1 / e === 1 / t)) || (e !== e && t !== t);
    }
    var st = typeof Object.is == "function" ? Object.is : mg;
    function wi(e, t) {
      if (st(e, t)) return !0;
      if (typeof e != "object" || e === null || typeof t != "object" || t === null) return !1;
      var n = Object.keys(e),
        r = Object.keys(t);
      if (n.length !== r.length) return !1;
      for (r = 0; r < n.length; r++) {
        var i = n[r];
        if (!_s.call(t, i) || !st(e[i], t[i])) return !1;
      }
      return !0;
    }
    function cd(e) {
      for (; e && e.firstChild;) e = e.firstChild;
      return e;
    }
    function ud(e, t) {
      var n = cd(e);
      e = 0;
      for (var r; n;) {
        if (n.nodeType === 3) {
          if (((r = e + n.textContent.length), e <= t && r >= t)) return { node: n, offset: t - e };
          e = r;
        }
        e: {
          for (; n;) {
            if (n.nextSibling) {
              n = n.nextSibling;
              break e;
            }
            n = n.parentNode;
          }
          n = void 0;
        }
        n = cd(n);
      }
    }
    function B0(e, t) {
      return e && t
        ? e === t
          ? !0
          : e && e.nodeType === 3
            ? !1
            : t && t.nodeType === 3
              ? B0(e, t.parentNode)
              : "contains" in e
                ? e.contains(t)
                : e.compareDocumentPosition
                  ? !!(e.compareDocumentPosition(t) & 16)
                  : !1
        : !1;
    }
    function N0() {
      for (var e = window, t = jo(); t instanceof e.HTMLIFrameElement;) {
        try {
          var n = typeof t.contentWindow.location.href == "string";
        } catch {
          n = !1;
        }
        if (n) e = t.contentWindow;
        else break;
        t = jo(e.document);
      }
      return t;
    }
    function Ql(e) {
      var t = e && e.nodeName && e.nodeName.toLowerCase();
      return (
        t &&
        ((t === "input" &&
          (e.type === "text" ||
            e.type === "search" ||
            e.type === "tel" ||
            e.type === "url" ||
            e.type === "password")) ||
          t === "textarea" ||
          e.contentEditable === "true")
      );
    }
    function yg(e) {
      var t = N0(),
        n = e.focusedElem,
        r = e.selectionRange;
      if (t !== n && n && n.ownerDocument && B0(n.ownerDocument.documentElement, n)) {
        if (r !== null && Ql(n)) {
          if (((t = r.start), (e = r.end), e === void 0 && (e = t), "selectionStart" in n))
            ((n.selectionStart = t), (n.selectionEnd = Math.min(e, n.value.length)));
          else if (((e = ((t = n.ownerDocument || document) && t.defaultView) || window), e.getSelection)) {
            e = e.getSelection();
            var i = n.textContent.length,
              o = Math.min(r.start, i);
            ((r = r.end === void 0 ? o : Math.min(r.end, i)),
              !e.extend && o > r && ((i = r), (r = o), (o = i)),
              (i = ud(n, o)));
            var s = ud(n, r);
            i &&
              s &&
              (e.rangeCount !== 1 ||
                e.anchorNode !== i.node ||
                e.anchorOffset !== i.offset ||
                e.focusNode !== s.node ||
                e.focusOffset !== s.offset) &&
              ((t = t.createRange()),
              t.setStart(i.node, i.offset),
              e.removeAllRanges(),
              o > r ? (e.addRange(t), e.extend(s.node, s.offset)) : (t.setEnd(s.node, s.offset), e.addRange(t)));
          }
        }
        for (t = [], e = n; (e = e.parentNode);)
          e.nodeType === 1 && t.push({ element: e, left: e.scrollLeft, top: e.scrollTop });
        for (typeof n.focus == "function" && n.focus(), n = 0; n < t.length; n++)
          ((e = t[n]), (e.element.scrollLeft = e.left), (e.element.scrollTop = e.top));
      }
    }
    var vg = Rt && "documentMode" in document && 11 >= document.documentMode,
      ar = null,
      ol = null,
      di = null,
      al = !1;
    function dd(e, t, n) {
      var r = n.window === n ? n.document : n.nodeType === 9 ? n : n.ownerDocument;
      al ||
        ar == null ||
        ar !== jo(r) ||
        ((r = ar),
        "selectionStart" in r && Ql(r)
          ? (r = { start: r.selectionStart, end: r.selectionEnd })
          : ((r = ((r.ownerDocument && r.ownerDocument.defaultView) || window).getSelection()),
            (r = {
              anchorNode: r.anchorNode,
              anchorOffset: r.anchorOffset,
              focusNode: r.focusNode,
              focusOffset: r.focusOffset,
            })),
        (di && wi(di, r)) ||
          ((di = r),
          (r = qo(ol, "onSelect")),
          0 < r.length &&
            ((t = new jl("onSelect", "select", null, t, n)), e.push({ event: t, listeners: r }), (t.target = ar))));
    }
    function Po(e, t) {
      var n = {};
      return ((n[e.toLowerCase()] = t.toLowerCase()), (n["Webkit" + e] = "webkit" + t), (n["Moz" + e] = "moz" + t), n);
    }
    var sr = {
        animationend: Po("Animation", "AnimationEnd"),
        animationiteration: Po("Animation", "AnimationIteration"),
        animationstart: Po("Animation", "AnimationStart"),
        transitionend: Po("Transition", "TransitionEnd"),
      },
      Es = {},
      D0 = {};
    Rt &&
      ((D0 = document.createElement("div").style),
      "AnimationEvent" in window ||
        (delete sr.animationend.animation, delete sr.animationiteration.animation, delete sr.animationstart.animation),
      "TransitionEvent" in window || delete sr.transitionend.transition);
    function ya(e) {
      if (Es[e]) return Es[e];
      if (!sr[e]) return e;
      var t = sr[e],
        n;
      for (n in t) if (t.hasOwnProperty(n) && n in D0) return (Es[e] = t[n]);
      return e;
    }
    var W0 = ya("animationend"),
      O0 = ya("animationiteration"),
      F0 = ya("animationstart"),
      H0 = ya("transitionend"),
      _0 = new Map(),
      fd =
        "abort auxClick cancel canPlay canPlayThrough click close contextMenu copy cut drag dragEnd dragEnter dragExit dragLeave dragOver dragStart drop durationChange emptied encrypted ended error gotPointerCapture input invalid keyDown keyPress keyUp load loadedData loadedMetadata loadStart lostPointerCapture mouseDown mouseMove mouseOut mouseOver mouseUp paste pause play playing pointerCancel pointerDown pointerMove pointerOut pointerOver pointerUp progress rateChange reset resize seeked seeking stalled submit suspend timeUpdate touchCancel touchEnd touchStart volumeChange scroll toggle touchMove waiting wheel".split(
          " ",
        );
    function pn(e, t) {
      (_0.set(e, t), Hn(t, [e]));
    }
    for (ko = 0; ko < fd.length; ko++)
      ((To = fd[ko]), (pd = To.toLowerCase()), (hd = To[0].toUpperCase() + To.slice(1)), pn(pd, "on" + hd));
    var To, pd, hd, ko;
    pn(W0, "onAnimationEnd");
    pn(O0, "onAnimationIteration");
    pn(F0, "onAnimationStart");
    pn("dblclick", "onDoubleClick");
    pn("focusin", "onFocus");
    pn("focusout", "onBlur");
    pn(H0, "onTransitionEnd");
    Cr("onMouseEnter", ["mouseout", "mouseover"]);
    Cr("onMouseLeave", ["mouseout", "mouseover"]);
    Cr("onPointerEnter", ["pointerout", "pointerover"]);
    Cr("onPointerLeave", ["pointerout", "pointerover"]);
    Hn("onChange", "change click focusin focusout input keydown keyup selectionchange".split(" "));
    Hn("onSelect", "focusout contextmenu dragend focusin keydown keyup mousedown mouseup selectionchange".split(" "));
    Hn("onBeforeInput", ["compositionend", "keypress", "textInput", "paste"]);
    Hn("onCompositionEnd", "compositionend focusout keydown keypress keyup mousedown".split(" "));
    Hn("onCompositionStart", "compositionstart focusout keydown keypress keyup mousedown".split(" "));
    Hn("onCompositionUpdate", "compositionupdate focusout keydown keypress keyup mousedown".split(" "));
    var ai =
        "abort canplay canplaythrough durationchange emptied encrypted ended error loadeddata loadedmetadata loadstart pause play playing progress ratechange resize seeked seeking stalled suspend timeupdate volumechange waiting".split(
          " ",
        ),
      Ag = new Set("cancel close invalid load scroll toggle".split(" ").concat(ai));
    function gd(e, t, n) {
      var r = e.type || "unknown-event";
      ((e.currentTarget = n), Ah(r, t, void 0, e), (e.currentTarget = null));
    }
    function z0(e, t) {
      t = (t & 4) !== 0;
      for (var n = 0; n < e.length; n++) {
        var r = e[n],
          i = r.event;
        r = r.listeners;
        e: {
          var o = void 0;
          if (t)
            for (var s = r.length - 1; 0 <= s; s--) {
              var l = r[s],
                c = l.instance,
                h = l.currentTarget;
              if (((l = l.listener), c !== o && i.isPropagationStopped())) break e;
              (gd(i, l, h), (o = c));
            }
          else
            for (s = 0; s < r.length; s++) {
              if (
                ((l = r[s]),
                (c = l.instance),
                (h = l.currentTarget),
                (l = l.listener),
                c !== o && i.isPropagationStopped())
              )
                break e;
              (gd(i, l, h), (o = c));
            }
        }
      }
      if ($o) throw ((e = tl), ($o = !1), (tl = null), e);
    }
    function K(e, t) {
      var n = t[dl];
      n === void 0 && (n = t[dl] = new Set());
      var r = e + "__bubble";
      n.has(r) || (G0(t, e, 2, !1), n.add(r));
    }
    function Is(e, t, n) {
      var r = 0;
      (t && (r |= 4), G0(n, e, r, t));
    }
    var Eo = "_reactListening" + Math.random().toString(36).slice(2);
    function Pi(e) {
      if (!e[Eo]) {
        ((e[Eo] = !0),
          Yd.forEach(function (n) {
            n !== "selectionchange" && (Ag.has(n) || Is(n, !1, e), Is(n, !0, e));
          }));
        var t = e.nodeType === 9 ? e : e.ownerDocument;
        t === null || t[Eo] || ((t[Eo] = !0), Is("selectionchange", !1, t));
      }
    }
    function G0(e, t, n, r) {
      switch (k0(t)) {
        case 1:
          var i = Dh;
          break;
        case 4:
          i = Wh;
          break;
        default:
          i = Gl;
      }
      ((n = i.bind(null, t, n, e)),
        (i = void 0),
        !el || (t !== "touchstart" && t !== "touchmove" && t !== "wheel") || (i = !0),
        r
          ? i !== void 0
            ? e.addEventListener(t, n, { capture: !0, passive: i })
            : e.addEventListener(t, n, !0)
          : i !== void 0
            ? e.addEventListener(t, n, { passive: i })
            : e.addEventListener(t, n, !1));
    }
    function xs(e, t, n, r, i) {
      var o = r;
      if (!(t & 1) && !(t & 2) && r !== null)
        e: for (;;) {
          if (r === null) return;
          var s = r.tag;
          if (s === 3 || s === 4) {
            var l = r.stateNode.containerInfo;
            if (l === i || (l.nodeType === 8 && l.parentNode === i)) break;
            if (s === 4)
              for (s = r.return; s !== null;) {
                var c = s.tag;
                if (
                  (c === 3 || c === 4) &&
                  ((c = s.stateNode.containerInfo), c === i || (c.nodeType === 8 && c.parentNode === i))
                )
                  return;
                s = s.return;
              }
            for (; l !== null;) {
              if (((s = xn(l)), s === null)) return;
              if (((c = s.tag), c === 5 || c === 6)) {
                r = o = s;
                continue e;
              }
              l = l.parentNode;
            }
          }
          r = r.return;
        }
      d0(function () {
        var h = o,
          v = Fl(n),
          A = [];
        e: {
          var y = _0.get(e);
          if (y !== void 0) {
            var E = jl,
              b = e;
            switch (e) {
              case "keypress":
                if (Wo(n) === 0) break e;
              case "keydown":
              case "keyup":
                E = qh;
                break;
              case "focusin":
                ((b = "focus"), (E = ks));
                break;
              case "focusout":
                ((b = "blur"), (E = ks));
                break;
              case "beforeblur":
              case "afterblur":
                E = ks;
                break;
              case "click":
                if (n.button === 2) break e;
              case "auxclick":
              case "dblclick":
              case "mousedown":
              case "mousemove":
              case "mouseup":
              case "mouseout":
              case "mouseover":
              case "contextmenu":
                E = nd;
                break;
              case "drag":
              case "dragend":
              case "dragenter":
              case "dragexit":
              case "dragleave":
              case "dragover":
              case "dragstart":
              case "drop":
                E = Hh;
                break;
              case "touchcancel":
              case "touchend":
              case "touchmove":
              case "touchstart":
                E = eg;
                break;
              case W0:
              case O0:
              case F0:
                E = Gh;
                break;
              case H0:
                E = ng;
                break;
              case "scroll":
                E = Oh;
                break;
              case "wheel":
                E = ig;
                break;
              case "copy":
              case "cut":
              case "paste":
                E = jh;
                break;
              case "gotpointercapture":
              case "lostpointercapture":
              case "pointercancel":
              case "pointerdown":
              case "pointermove":
              case "pointerout":
              case "pointerover":
              case "pointerup":
                E = id;
            }
            var k = (t & 4) !== 0,
              L = !k && e === "scroll",
              f = k ? (y !== null ? y + "Capture" : null) : y;
            k = [];
            for (var u = h, p; u !== null;) {
              p = u;
              var C = p.stateNode;
              if (
                (p.tag === 5 &&
                  C !== null &&
                  ((p = C), f !== null && ((C = vi(u, f)), C != null && k.push(ki(u, C, p)))),
                L)
              )
                break;
              u = u.return;
            }
            0 < k.length && ((y = new E(y, b, null, n, v)), A.push({ event: y, listeners: k }));
          }
        }
        if (!(t & 7)) {
          e: {
            if (
              ((y = e === "mouseover" || e === "pointerover"),
              (E = e === "mouseout" || e === "pointerout"),
              y && n !== Xs && (b = n.relatedTarget || n.fromElement) && (xn(b) || b[Mt]))
            )
              break e;
            if (
              (E || y) &&
              ((y = v.window === v ? v : (y = v.ownerDocument) ? y.defaultView || y.parentWindow : window),
              E
                ? ((b = n.relatedTarget || n.toElement),
                  (E = h),
                  (b = b ? xn(b) : null),
                  b !== null && ((L = _n(b)), b !== L || (b.tag !== 5 && b.tag !== 6)) && (b = null))
                : ((E = null), (b = h)),
              E !== b)
            ) {
              if (
                ((k = nd),
                (C = "onMouseLeave"),
                (f = "onMouseEnter"),
                (u = "mouse"),
                (e === "pointerout" || e === "pointerover") &&
                  ((k = id), (C = "onPointerLeave"), (f = "onPointerEnter"), (u = "pointer")),
                (L = E == null ? y : lr(E)),
                (p = b == null ? y : lr(b)),
                (y = new k(C, u + "leave", E, n, v)),
                (y.target = L),
                (y.relatedTarget = p),
                (C = null),
                xn(v) === h && ((k = new k(f, u + "enter", b, n, v)), (k.target = p), (k.relatedTarget = L), (C = k)),
                (L = C),
                E && b)
              )
                t: {
                  for (k = E, f = b, u = 0, p = k; p; p = nr(p)) u++;
                  for (p = 0, C = f; C; C = nr(C)) p++;
                  for (; 0 < u - p;) ((k = nr(k)), u--);
                  for (; 0 < p - u;) ((f = nr(f)), p--);
                  for (; u--;) {
                    if (k === f || (f !== null && k === f.alternate)) break t;
                    ((k = nr(k)), (f = nr(f)));
                  }
                  k = null;
                }
              else k = null;
              (E !== null && md(A, y, E, k, !1), b !== null && L !== null && md(A, L, b, k, !0));
            }
          }
          e: {
            if (
              ((y = h ? lr(h) : window),
              (E = y.nodeName && y.nodeName.toLowerCase()),
              E === "select" || (E === "input" && y.type === "file"))
            )
              var I = dg;
            else if (sd(y))
              if (R0) I = gg;
              else {
                I = pg;
                var B = fg;
              }
            else
              (E = y.nodeName) &&
                E.toLowerCase() === "input" &&
                (y.type === "checkbox" || y.type === "radio") &&
                (I = hg);
            if (I && (I = I(e, h))) {
              L0(A, I, n, v);
              break e;
            }
            (B && B(e, y, h),
              e === "focusout" &&
                (B = y._wrapperState) &&
                B.controlled &&
                y.type === "number" &&
                Qs(y, "number", y.value));
          }
          switch (((B = h ? lr(h) : window), e)) {
            case "focusin":
              (sd(B) || B.contentEditable === "true") && ((ar = B), (ol = h), (di = null));
              break;
            case "focusout":
              di = ol = ar = null;
              break;
            case "mousedown":
              al = !0;
              break;
            case "contextmenu":
            case "mouseup":
            case "dragend":
              ((al = !1), dd(A, n, v));
              break;
            case "selectionchange":
              if (vg) break;
            case "keydown":
            case "keyup":
              dd(A, n, v);
          }
          var R;
          if ($l)
            e: {
              switch (e) {
                case "compositionstart":
                  var N = "onCompositionStart";
                  break e;
                case "compositionend":
                  N = "onCompositionEnd";
                  break e;
                case "compositionupdate":
                  N = "onCompositionUpdate";
                  break e;
              }
              N = void 0;
            }
          else
            or
              ? I0(e, n) && (N = "onCompositionEnd")
              : e === "keydown" && n.keyCode === 229 && (N = "onCompositionStart");
          (N &&
            (E0 &&
              n.locale !== "ko" &&
              (or || N !== "onCompositionStart"
                ? N === "onCompositionEnd" && or && (R = T0())
                : ((en = v), (Ul = "value" in en ? en.value : en.textContent), (or = !0))),
            (B = qo(h, N)),
            0 < B.length &&
              ((N = new rd(N, e, null, n, v)),
              A.push({ event: N, listeners: B }),
              R ? (N.data = R) : ((R = x0(n)), R !== null && (N.data = R)))),
            (R = ag ? sg(e, n) : lg(e, n)) &&
              ((h = qo(h, "onBeforeInput")),
              0 < h.length &&
                ((v = new rd("onBeforeInput", "beforeinput", null, n, v)),
                A.push({ event: v, listeners: h }),
                (v.data = R))));
        }
        z0(A, t);
      });
    }
    function ki(e, t, n) {
      return { instance: e, listener: t, currentTarget: n };
    }
    function qo(e, t) {
      for (var n = t + "Capture", r = []; e !== null;) {
        var i = e,
          o = i.stateNode;
        (i.tag === 5 &&
          o !== null &&
          ((i = o),
          (o = vi(e, n)),
          o != null && r.unshift(ki(e, o, i)),
          (o = vi(e, t)),
          o != null && r.push(ki(e, o, i))),
          (e = e.return));
      }
      return r;
    }
    function nr(e) {
      if (e === null) return null;
      do e = e.return;
      while (e && e.tag !== 5);
      return e || null;
    }
    function md(e, t, n, r, i) {
      for (var o = t._reactName, s = []; n !== null && n !== r;) {
        var l = n,
          c = l.alternate,
          h = l.stateNode;
        if (c !== null && c === r) break;
        (l.tag === 5 &&
          h !== null &&
          ((l = h),
          i
            ? ((c = vi(n, o)), c != null && s.unshift(ki(n, c, l)))
            : i || ((c = vi(n, o)), c != null && s.push(ki(n, c, l)))),
          (n = n.return));
      }
      s.length !== 0 && e.push({ event: t, listeners: s });
    }
    var bg = /\r\n?/g,
      Cg = /\u0000|\uFFFD/g;
    function yd(e) {
      return (typeof e == "string" ? e : "" + e)
        .replace(
          bg,
          `
`,
        )
        .replace(Cg, "");
    }
    function Io(e, t, n) {
      if (((t = yd(t)), yd(e) !== t && n)) throw Error(P(425));
    }
    function Xo() {}
    var sl = null,
      ll = null;
    function cl(e, t) {
      return (
        e === "textarea" ||
        e === "noscript" ||
        typeof t.children == "string" ||
        typeof t.children == "number" ||
        (typeof t.dangerouslySetInnerHTML == "object" &&
          t.dangerouslySetInnerHTML !== null &&
          t.dangerouslySetInnerHTML.__html != null)
      );
    }
    var ul = typeof setTimeout == "function" ? setTimeout : void 0,
      Sg = typeof clearTimeout == "function" ? clearTimeout : void 0,
      vd = typeof Promise == "function" ? Promise : void 0,
      wg =
        typeof queueMicrotask == "function"
          ? queueMicrotask
          : typeof vd < "u"
            ? function (e) {
                return vd.resolve(null).then(e).catch(Pg);
              }
            : ul;
    function Pg(e) {
      setTimeout(function () {
        throw e;
      });
    }
    function Ls(e, t) {
      var n = t,
        r = 0;
      do {
        var i = n.nextSibling;
        if ((e.removeChild(n), i && i.nodeType === 8))
          if (((n = i.data), n === "/$")) {
            if (r === 0) {
              (e.removeChild(i), Ci(t));
              return;
            }
            r--;
          } else (n !== "$" && n !== "$?" && n !== "$!") || r++;
        n = i;
      } while (n);
      Ci(t);
    }
    function an(e) {
      for (; e != null; e = e.nextSibling) {
        var t = e.nodeType;
        if (t === 1 || t === 3) break;
        if (t === 8) {
          if (((t = e.data), t === "$" || t === "$!" || t === "$?")) break;
          if (t === "/$") return null;
        }
      }
      return e;
    }
    function Ad(e) {
      e = e.previousSibling;
      for (var t = 0; e;) {
        if (e.nodeType === 8) {
          var n = e.data;
          if (n === "$" || n === "$!" || n === "$?") {
            if (t === 0) return e;
            t--;
          } else n === "/$" && t++;
        }
        e = e.previousSibling;
      }
      return null;
    }
    var xr = Math.random().toString(36).slice(2),
      At = "__reactFiber$" + xr,
      Ti = "__reactProps$" + xr,
      Mt = "__reactContainer$" + xr,
      dl = "__reactEvents$" + xr,
      kg = "__reactListeners$" + xr,
      Tg = "__reactHandles$" + xr;
    function xn(e) {
      var t = e[At];
      if (t) return t;
      for (var n = e.parentNode; n;) {
        if ((t = n[Mt] || n[At])) {
          if (((n = t.alternate), t.child !== null || (n !== null && n.child !== null)))
            for (e = Ad(e); e !== null;) {
              if ((n = e[At])) return n;
              e = Ad(e);
            }
          return t;
        }
        ((e = n), (n = e.parentNode));
      }
      return null;
    }
    function Di(e) {
      return ((e = e[At] || e[Mt]), !e || (e.tag !== 5 && e.tag !== 6 && e.tag !== 13 && e.tag !== 3) ? null : e);
    }
    function lr(e) {
      if (e.tag === 5 || e.tag === 6) return e.stateNode;
      throw Error(P(33));
    }
    function va(e) {
      return e[Ti] || null;
    }
    var fl = [],
      cr = -1;
    function hn(e) {
      return { current: e };
    }
    function Y(e) {
      0 > cr || ((e.current = fl[cr]), (fl[cr] = null), cr--);
    }
    function Q(e, t) {
      (cr++, (fl[cr] = e.current), (e.current = t));
    }
    var fn = {},
      Ce = hn(fn),
      Me = hn(!1),
      Nn = fn;
    function Sr(e, t) {
      var n = e.type.contextTypes;
      if (!n) return fn;
      var r = e.stateNode;
      if (r && r.__reactInternalMemoizedUnmaskedChildContext === t) return r.__reactInternalMemoizedMaskedChildContext;
      var i = {},
        o;
      for (o in n) i[o] = t[o];
      return (
        r &&
          ((e = e.stateNode),
          (e.__reactInternalMemoizedUnmaskedChildContext = t),
          (e.__reactInternalMemoizedMaskedChildContext = i)),
        i
      );
    }
    function Be(e) {
      return ((e = e.childContextTypes), e != null);
    }
    function Zo() {
      (Y(Me), Y(Ce));
    }
    function bd(e, t, n) {
      if (Ce.current !== fn) throw Error(P(168));
      (Q(Ce, t), Q(Me, n));
    }
    function U0(e, t, n) {
      var r = e.stateNode;
      if (((t = t.childContextTypes), typeof r.getChildContext != "function")) return n;
      r = r.getChildContext();
      for (var i in r) if (!(i in t)) throw Error(P(108, fh(e) || "Unknown", i));
      return ne({}, n, r);
    }
    function ea(e) {
      return (
        (e = ((e = e.stateNode) && e.__reactInternalMemoizedMergedChildContext) || fn),
        (Nn = Ce.current),
        Q(Ce, e),
        Q(Me, Me.current),
        !0
      );
    }
    function Cd(e, t, n) {
      var r = e.stateNode;
      if (!r) throw Error(P(169));
      (n ? ((e = U0(e, t, Nn)), (r.__reactInternalMemoizedMergedChildContext = e), Y(Me), Y(Ce), Q(Ce, e)) : Y(Me),
        Q(Me, n));
    }
    var Et = null,
      Aa = !1,
      Rs = !1;
    function j0(e) {
      Et === null ? (Et = [e]) : Et.push(e);
    }
    function Eg(e) {
      ((Aa = !0), j0(e));
    }
    function gn() {
      if (!Rs && Et !== null) {
        Rs = !0;
        var e = 0,
          t = G;
        try {
          var n = Et;
          for (G = 1; e < n.length; e++) {
            var r = n[e];
            do r = r(!0);
            while (r !== null);
          }
          ((Et = null), (Aa = !1));
        } catch (i) {
          throw (Et !== null && (Et = Et.slice(e + 1)), g0(Hl, gn), i);
        } finally {
          ((G = t), (Rs = !1));
        }
      }
      return null;
    }
    var ur = [],
      dr = 0,
      ta = null,
      na = 0,
      je = [],
      Ve = 0,
      Dn = null,
      It = 1,
      xt = "";
    function En(e, t) {
      ((ur[dr++] = na), (ur[dr++] = ta), (ta = e), (na = t));
    }
    function V0(e, t, n) {
      ((je[Ve++] = It), (je[Ve++] = xt), (je[Ve++] = Dn), (Dn = e));
      var r = It;
      e = xt;
      var i = 32 - ot(r) - 1;
      ((r &= ~(1 << i)), (n += 1));
      var o = 32 - ot(t) + i;
      if (30 < o) {
        var s = i - (i % 5);
        ((o = (r & ((1 << s) - 1)).toString(32)),
          (r >>= s),
          (i -= s),
          (It = (1 << (32 - ot(t) + i)) | (n << i) | r),
          (xt = o + e));
      } else ((It = (1 << o) | (n << i) | r), (xt = e));
    }
    function Kl(e) {
      e.return !== null && (En(e, 1), V0(e, 1, 0));
    }
    function Yl(e) {
      for (; e === ta;) ((ta = ur[--dr]), (ur[dr] = null), (na = ur[--dr]), (ur[dr] = null));
      for (; e === Dn;)
        ((Dn = je[--Ve]), (je[Ve] = null), (xt = je[--Ve]), (je[Ve] = null), (It = je[--Ve]), (je[Ve] = null));
    }
    var Fe = null,
      Oe = null,
      q = !1,
      it = null;
    function $0(e, t) {
      var n = $e(5, null, null, 0);
      ((n.elementType = "DELETED"),
        (n.stateNode = t),
        (n.return = e),
        (t = e.deletions),
        t === null ? ((e.deletions = [n]), (e.flags |= 16)) : t.push(n));
    }
    function Sd(e, t) {
      switch (e.tag) {
        case 5:
          var n = e.type;
          return (
            (t = t.nodeType !== 1 || n.toLowerCase() !== t.nodeName.toLowerCase() ? null : t),
            t !== null ? ((e.stateNode = t), (Fe = e), (Oe = an(t.firstChild)), !0) : !1
          );
        case 6:
          return (
            (t = e.pendingProps === "" || t.nodeType !== 3 ? null : t),
            t !== null ? ((e.stateNode = t), (Fe = e), (Oe = null), !0) : !1
          );
        case 13:
          return (
            (t = t.nodeType !== 8 ? null : t),
            t !== null
              ? ((n = Dn !== null ? { id: It, overflow: xt } : null),
                (e.memoizedState = { dehydrated: t, treeContext: n, retryLane: 1073741824 }),
                (n = $e(18, null, null, 0)),
                (n.stateNode = t),
                (n.return = e),
                (e.child = n),
                (Fe = e),
                (Oe = null),
                !0)
              : !1
          );
        default:
          return !1;
      }
    }
    function pl(e) {
      return (e.mode & 1) !== 0 && (e.flags & 128) === 0;
    }
    function hl(e) {
      if (q) {
        var t = Oe;
        if (t) {
          var n = t;
          if (!Sd(e, t)) {
            if (pl(e)) throw Error(P(418));
            t = an(n.nextSibling);
            var r = Fe;
            t && Sd(e, t) ? $0(r, n) : ((e.flags = (e.flags & -4097) | 2), (q = !1), (Fe = e));
          }
        } else {
          if (pl(e)) throw Error(P(418));
          ((e.flags = (e.flags & -4097) | 2), (q = !1), (Fe = e));
        }
      }
    }
    function wd(e) {
      for (e = e.return; e !== null && e.tag !== 5 && e.tag !== 3 && e.tag !== 13;) e = e.return;
      Fe = e;
    }
    function xo(e) {
      if (e !== Fe) return !1;
      if (!q) return (wd(e), (q = !0), !1);
      var t;
      if (
        ((t = e.tag !== 3) &&
          !(t = e.tag !== 5) &&
          ((t = e.type), (t = t !== "head" && t !== "body" && !cl(e.type, e.memoizedProps))),
        t && (t = Oe))
      ) {
        if (pl(e)) throw (Q0(), Error(P(418)));
        for (; t;) ($0(e, t), (t = an(t.nextSibling)));
      }
      if ((wd(e), e.tag === 13)) {
        if (((e = e.memoizedState), (e = e !== null ? e.dehydrated : null), !e)) throw Error(P(317));
        e: {
          for (e = e.nextSibling, t = 0; e;) {
            if (e.nodeType === 8) {
              var n = e.data;
              if (n === "/$") {
                if (t === 0) {
                  Oe = an(e.nextSibling);
                  break e;
                }
                t--;
              } else (n !== "$" && n !== "$!" && n !== "$?") || t++;
            }
            e = e.nextSibling;
          }
          Oe = null;
        }
      } else Oe = Fe ? an(e.stateNode.nextSibling) : null;
      return !0;
    }
    function Q0() {
      for (var e = Oe; e;) e = an(e.nextSibling);
    }
    function wr() {
      ((Oe = Fe = null), (q = !1));
    }
    function Jl(e) {
      it === null ? (it = [e]) : it.push(e);
    }
    var Ig = Dt.ReactCurrentBatchConfig;
    function Zr(e, t, n) {
      if (((e = n.ref), e !== null && typeof e != "function" && typeof e != "object")) {
        if (n._owner) {
          if (((n = n._owner), n)) {
            if (n.tag !== 1) throw Error(P(309));
            var r = n.stateNode;
          }
          if (!r) throw Error(P(147, e));
          var i = r,
            o = "" + e;
          return t !== null && t.ref !== null && typeof t.ref == "function" && t.ref._stringRef === o
            ? t.ref
            : ((t = function (s) {
                var l = i.refs;
                s === null ? delete l[o] : (l[o] = s);
              }),
              (t._stringRef = o),
              t);
        }
        if (typeof e != "string") throw Error(P(284));
        if (!n._owner) throw Error(P(290, e));
      }
      return e;
    }
    function Lo(e, t) {
      throw (
        (e = Object.prototype.toString.call(t)),
        Error(P(31, e === "[object Object]" ? "object with keys {" + Object.keys(t).join(", ") + "}" : e))
      );
    }
    function Pd(e) {
      var t = e._init;
      return t(e._payload);
    }
    function K0(e) {
      function t(f, u) {
        if (e) {
          var p = f.deletions;
          p === null ? ((f.deletions = [u]), (f.flags |= 16)) : p.push(u);
        }
      }
      function n(f, u) {
        if (!e) return null;
        for (; u !== null;) (t(f, u), (u = u.sibling));
        return null;
      }
      function r(f, u) {
        for (f = new Map(); u !== null;) (u.key !== null ? f.set(u.key, u) : f.set(u.index, u), (u = u.sibling));
        return f;
      }
      function i(f, u) {
        return ((f = un(f, u)), (f.index = 0), (f.sibling = null), f);
      }
      function o(f, u, p) {
        return (
          (f.index = p),
          e
            ? ((p = f.alternate), p !== null ? ((p = p.index), p < u ? ((f.flags |= 2), u) : p) : ((f.flags |= 2), u))
            : ((f.flags |= 1048576), u)
        );
      }
      function s(f) {
        return (e && f.alternate === null && (f.flags |= 2), f);
      }
      function l(f, u, p, C) {
        return u === null || u.tag !== 6
          ? ((u = Fs(p, f.mode, C)), (u.return = f), u)
          : ((u = i(u, p)), (u.return = f), u);
      }
      function c(f, u, p, C) {
        var I = p.type;
        return I === ir
          ? v(f, u, p.props.children, C, p.key)
          : u !== null &&
              (u.elementType === I || (typeof I == "object" && I !== null && I.$$typeof === Jt && Pd(I) === u.type))
            ? ((C = i(u, p.props)), (C.ref = Zr(f, u, p)), (C.return = f), C)
            : ((C = Uo(p.type, p.key, p.props, null, f.mode, C)), (C.ref = Zr(f, u, p)), (C.return = f), C);
      }
      function h(f, u, p, C) {
        return u === null ||
          u.tag !== 4 ||
          u.stateNode.containerInfo !== p.containerInfo ||
          u.stateNode.implementation !== p.implementation
          ? ((u = Hs(p, f.mode, C)), (u.return = f), u)
          : ((u = i(u, p.children || [])), (u.return = f), u);
      }
      function v(f, u, p, C, I) {
        return u === null || u.tag !== 7
          ? ((u = Bn(p, f.mode, C, I)), (u.return = f), u)
          : ((u = i(u, p)), (u.return = f), u);
      }
      function A(f, u, p) {
        if ((typeof u == "string" && u !== "") || typeof u == "number")
          return ((u = Fs("" + u, f.mode, p)), (u.return = f), u);
        if (typeof u == "object" && u !== null) {
          switch (u.$$typeof) {
            case go:
              return ((p = Uo(u.type, u.key, u.props, null, f.mode, p)), (p.ref = Zr(f, null, u)), (p.return = f), p);
            case rr:
              return ((u = Hs(u, f.mode, p)), (u.return = f), u);
            case Jt:
              var C = u._init;
              return A(f, C(u._payload), p);
          }
          if (ii(u) || Yr(u)) return ((u = Bn(u, f.mode, p, null)), (u.return = f), u);
          Lo(f, u);
        }
        return null;
      }
      function y(f, u, p, C) {
        var I = u !== null ? u.key : null;
        if ((typeof p == "string" && p !== "") || typeof p == "number") return I !== null ? null : l(f, u, "" + p, C);
        if (typeof p == "object" && p !== null) {
          switch (p.$$typeof) {
            case go:
              return p.key === I ? c(f, u, p, C) : null;
            case rr:
              return p.key === I ? h(f, u, p, C) : null;
            case Jt:
              return ((I = p._init), y(f, u, I(p._payload), C));
          }
          if (ii(p) || Yr(p)) return I !== null ? null : v(f, u, p, C, null);
          Lo(f, p);
        }
        return null;
      }
      function E(f, u, p, C, I) {
        if ((typeof C == "string" && C !== "") || typeof C == "number")
          return ((f = f.get(p) || null), l(u, f, "" + C, I));
        if (typeof C == "object" && C !== null) {
          switch (C.$$typeof) {
            case go:
              return ((f = f.get(C.key === null ? p : C.key) || null), c(u, f, C, I));
            case rr:
              return ((f = f.get(C.key === null ? p : C.key) || null), h(u, f, C, I));
            case Jt:
              var B = C._init;
              return E(f, u, p, B(C._payload), I);
          }
          if (ii(C) || Yr(C)) return ((f = f.get(p) || null), v(u, f, C, I, null));
          Lo(u, C);
        }
        return null;
      }
      function b(f, u, p, C) {
        for (var I = null, B = null, R = u, N = (u = 0), Z = null; R !== null && N < p.length; N++) {
          R.index > N ? ((Z = R), (R = null)) : (Z = R.sibling);
          var W = y(f, R, p[N], C);
          if (W === null) {
            R === null && (R = Z);
            break;
          }
          (e && R && W.alternate === null && t(f, R),
            (u = o(W, u, N)),
            B === null ? (I = W) : (B.sibling = W),
            (B = W),
            (R = Z));
        }
        if (N === p.length) return (n(f, R), q && En(f, N), I);
        if (R === null) {
          for (; N < p.length; N++)
            ((R = A(f, p[N], C)), R !== null && ((u = o(R, u, N)), B === null ? (I = R) : (B.sibling = R), (B = R)));
          return (q && En(f, N), I);
        }
        for (R = r(f, R); N < p.length; N++)
          ((Z = E(R, f, N, p[N], C)),
            Z !== null &&
              (e && Z.alternate !== null && R.delete(Z.key === null ? N : Z.key),
              (u = o(Z, u, N)),
              B === null ? (I = Z) : (B.sibling = Z),
              (B = Z)));
        return (
          e &&
            R.forEach(function (xe) {
              return t(f, xe);
            }),
          q && En(f, N),
          I
        );
      }
      function k(f, u, p, C) {
        var I = Yr(p);
        if (typeof I != "function") throw Error(P(150));
        if (((p = I.call(p)), p == null)) throw Error(P(151));
        for (var B = (I = null), R = u, N = (u = 0), Z = null, W = p.next(); R !== null && !W.done; N++, W = p.next()) {
          R.index > N ? ((Z = R), (R = null)) : (Z = R.sibling);
          var xe = y(f, R, W.value, C);
          if (xe === null) {
            R === null && (R = Z);
            break;
          }
          (e && R && xe.alternate === null && t(f, R),
            (u = o(xe, u, N)),
            B === null ? (I = xe) : (B.sibling = xe),
            (B = xe),
            (R = Z));
        }
        if (W.done) return (n(f, R), q && En(f, N), I);
        if (R === null) {
          for (; !W.done; N++, W = p.next())
            ((W = A(f, W.value, C)), W !== null && ((u = o(W, u, N)), B === null ? (I = W) : (B.sibling = W), (B = W)));
          return (q && En(f, N), I);
        }
        for (R = r(f, R); !W.done; N++, W = p.next())
          ((W = E(R, f, N, W.value, C)),
            W !== null &&
              (e && W.alternate !== null && R.delete(W.key === null ? N : W.key),
              (u = o(W, u, N)),
              B === null ? (I = W) : (B.sibling = W),
              (B = W)));
        return (
          e &&
            R.forEach(function (bn) {
              return t(f, bn);
            }),
          q && En(f, N),
          I
        );
      }
      function L(f, u, p, C) {
        if (
          (typeof p == "object" && p !== null && p.type === ir && p.key === null && (p = p.props.children),
          typeof p == "object" && p !== null)
        ) {
          switch (p.$$typeof) {
            case go:
              e: {
                for (var I = p.key, B = u; B !== null;) {
                  if (B.key === I) {
                    if (((I = p.type), I === ir)) {
                      if (B.tag === 7) {
                        (n(f, B.sibling), (u = i(B, p.props.children)), (u.return = f), (f = u));
                        break e;
                      }
                    } else if (
                      B.elementType === I ||
                      (typeof I == "object" && I !== null && I.$$typeof === Jt && Pd(I) === B.type)
                    ) {
                      (n(f, B.sibling), (u = i(B, p.props)), (u.ref = Zr(f, B, p)), (u.return = f), (f = u));
                      break e;
                    }
                    n(f, B);
                    break;
                  } else t(f, B);
                  B = B.sibling;
                }
                p.type === ir
                  ? ((u = Bn(p.props.children, f.mode, C, p.key)), (u.return = f), (f = u))
                  : ((C = Uo(p.type, p.key, p.props, null, f.mode, C)), (C.ref = Zr(f, u, p)), (C.return = f), (f = C));
              }
              return s(f);
            case rr:
              e: {
                for (B = p.key; u !== null;) {
                  if (u.key === B)
                    if (
                      u.tag === 4 &&
                      u.stateNode.containerInfo === p.containerInfo &&
                      u.stateNode.implementation === p.implementation
                    ) {
                      (n(f, u.sibling), (u = i(u, p.children || [])), (u.return = f), (f = u));
                      break e;
                    } else {
                      n(f, u);
                      break;
                    }
                  else t(f, u);
                  u = u.sibling;
                }
                ((u = Hs(p, f.mode, C)), (u.return = f), (f = u));
              }
              return s(f);
            case Jt:
              return ((B = p._init), L(f, u, B(p._payload), C));
          }
          if (ii(p)) return b(f, u, p, C);
          if (Yr(p)) return k(f, u, p, C);
          Lo(f, p);
        }
        return (typeof p == "string" && p !== "") || typeof p == "number"
          ? ((p = "" + p),
            u !== null && u.tag === 6
              ? (n(f, u.sibling), (u = i(u, p)), (u.return = f), (f = u))
              : (n(f, u), (u = Fs(p, f.mode, C)), (u.return = f), (f = u)),
            s(f))
          : n(f, u);
      }
      return L;
    }
    var Pr = K0(!0),
      Y0 = K0(!1),
      ra = hn(null),
      ia = null,
      fr = null,
      ql = null;
    function Xl() {
      ql = fr = ia = null;
    }
    function Zl(e) {
      var t = ra.current;
      (Y(ra), (e._currentValue = t));
    }
    function gl(e, t, n) {
      for (; e !== null;) {
        var r = e.alternate;
        if (
          ((e.childLanes & t) !== t
            ? ((e.childLanes |= t), r !== null && (r.childLanes |= t))
            : r !== null && (r.childLanes & t) !== t && (r.childLanes |= t),
          e === n)
        )
          break;
        e = e.return;
      }
    }
    function Ar(e, t) {
      ((ia = e),
        (ql = fr = null),
        (e = e.dependencies),
        e !== null && e.firstContext !== null && (e.lanes & t && (Re = !0), (e.firstContext = null)));
    }
    function Ke(e) {
      var t = e._currentValue;
      if (ql !== e)
        if (((e = { context: e, memoizedValue: t, next: null }), fr === null)) {
          if (ia === null) throw Error(P(308));
          ((fr = e), (ia.dependencies = { lanes: 0, firstContext: e }));
        } else fr = fr.next = e;
      return t;
    }
    var Ln = null;
    function ec(e) {
      Ln === null ? (Ln = [e]) : Ln.push(e);
    }
    function J0(e, t, n, r) {
      var i = t.interleaved;
      return (i === null ? ((n.next = n), ec(t)) : ((n.next = i.next), (i.next = n)), (t.interleaved = n), Bt(e, r));
    }
    function Bt(e, t) {
      e.lanes |= t;
      var n = e.alternate;
      for (n !== null && (n.lanes |= t), n = e, e = e.return; e !== null;)
        ((e.childLanes |= t), (n = e.alternate), n !== null && (n.childLanes |= t), (n = e), (e = e.return));
      return n.tag === 3 ? n.stateNode : null;
    }
    var qt = !1;
    function tc(e) {
      e.updateQueue = {
        baseState: e.memoizedState,
        firstBaseUpdate: null,
        lastBaseUpdate: null,
        shared: { pending: null, interleaved: null, lanes: 0 },
        effects: null,
      };
    }
    function q0(e, t) {
      ((e = e.updateQueue),
        t.updateQueue === e &&
          (t.updateQueue = {
            baseState: e.baseState,
            firstBaseUpdate: e.firstBaseUpdate,
            lastBaseUpdate: e.lastBaseUpdate,
            shared: e.shared,
            effects: e.effects,
          }));
    }
    function Lt(e, t) {
      return { eventTime: e, lane: t, tag: 0, payload: null, callback: null, next: null };
    }
    function sn(e, t, n) {
      var r = e.updateQueue;
      if (r === null) return null;
      if (((r = r.shared), _ & 2)) {
        var i = r.pending;
        return (i === null ? (t.next = t) : ((t.next = i.next), (i.next = t)), (r.pending = t), Bt(e, n));
      }
      return (
        (i = r.interleaved),
        i === null ? ((t.next = t), ec(r)) : ((t.next = i.next), (i.next = t)),
        (r.interleaved = t),
        Bt(e, n)
      );
    }
    function Oo(e, t, n) {
      if (((t = t.updateQueue), t !== null && ((t = t.shared), (n & 4194240) !== 0))) {
        var r = t.lanes;
        ((r &= e.pendingLanes), (n |= r), (t.lanes = n), _l(e, n));
      }
    }
    function kd(e, t) {
      var n = e.updateQueue,
        r = e.alternate;
      if (r !== null && ((r = r.updateQueue), n === r)) {
        var i = null,
          o = null;
        if (((n = n.firstBaseUpdate), n !== null)) {
          do {
            var s = {
              eventTime: n.eventTime,
              lane: n.lane,
              tag: n.tag,
              payload: n.payload,
              callback: n.callback,
              next: null,
            };
            (o === null ? (i = o = s) : (o = o.next = s), (n = n.next));
          } while (n !== null);
          o === null ? (i = o = t) : (o = o.next = t);
        } else i = o = t;
        ((n = { baseState: r.baseState, firstBaseUpdate: i, lastBaseUpdate: o, shared: r.shared, effects: r.effects }),
          (e.updateQueue = n));
        return;
      }
      ((e = n.lastBaseUpdate), e === null ? (n.firstBaseUpdate = t) : (e.next = t), (n.lastBaseUpdate = t));
    }
    function oa(e, t, n, r) {
      var i = e.updateQueue;
      qt = !1;
      var o = i.firstBaseUpdate,
        s = i.lastBaseUpdate,
        l = i.shared.pending;
      if (l !== null) {
        i.shared.pending = null;
        var c = l,
          h = c.next;
        ((c.next = null), s === null ? (o = h) : (s.next = h), (s = c));
        var v = e.alternate;
        v !== null &&
          ((v = v.updateQueue),
          (l = v.lastBaseUpdate),
          l !== s && (l === null ? (v.firstBaseUpdate = h) : (l.next = h), (v.lastBaseUpdate = c)));
      }
      if (o !== null) {
        var A = i.baseState;
        ((s = 0), (v = h = c = null), (l = o));
        do {
          var y = l.lane,
            E = l.eventTime;
          if ((r & y) === y) {
            v !== null &&
              (v = v.next =
                { eventTime: E, lane: 0, tag: l.tag, payload: l.payload, callback: l.callback, next: null });
            e: {
              var b = e,
                k = l;
              switch (((y = t), (E = n), k.tag)) {
                case 1:
                  if (((b = k.payload), typeof b == "function")) {
                    A = b.call(E, A, y);
                    break e;
                  }
                  A = b;
                  break e;
                case 3:
                  b.flags = (b.flags & -65537) | 128;
                case 0:
                  if (((b = k.payload), (y = typeof b == "function" ? b.call(E, A, y) : b), y == null)) break e;
                  A = ne({}, A, y);
                  break e;
                case 2:
                  qt = !0;
              }
            }
            l.callback !== null &&
              l.lane !== 0 &&
              ((e.flags |= 64), (y = i.effects), y === null ? (i.effects = [l]) : y.push(l));
          } else
            ((E = { eventTime: E, lane: y, tag: l.tag, payload: l.payload, callback: l.callback, next: null }),
              v === null ? ((h = v = E), (c = A)) : (v = v.next = E),
              (s |= y));
          if (((l = l.next), l === null)) {
            if (((l = i.shared.pending), l === null)) break;
            ((y = l), (l = y.next), (y.next = null), (i.lastBaseUpdate = y), (i.shared.pending = null));
          }
        } while (!0);
        if (
          (v === null && (c = A),
          (i.baseState = c),
          (i.firstBaseUpdate = h),
          (i.lastBaseUpdate = v),
          (t = i.shared.interleaved),
          t !== null)
        ) {
          i = t;
          do ((s |= i.lane), (i = i.next));
          while (i !== t);
        } else o === null && (i.shared.lanes = 0);
        ((On |= s), (e.lanes = s), (e.memoizedState = A));
      }
    }
    function Td(e, t, n) {
      if (((e = t.effects), (t.effects = null), e !== null))
        for (t = 0; t < e.length; t++) {
          var r = e[t],
            i = r.callback;
          if (i !== null) {
            if (((r.callback = null), (r = n), typeof i != "function")) throw Error(P(191, i));
            i.call(r);
          }
        }
    }
    var Wi = {},
      Ct = hn(Wi),
      Ei = hn(Wi),
      Ii = hn(Wi);
    function Rn(e) {
      if (e === Wi) throw Error(P(174));
      return e;
    }
    function nc(e, t) {
      switch ((Q(Ii, t), Q(Ei, e), Q(Ct, Wi), (e = t.nodeType), e)) {
        case 9:
        case 11:
          t = (t = t.documentElement) ? t.namespaceURI : Ys(null, "");
          break;
        default:
          ((e = e === 8 ? t.parentNode : t), (t = e.namespaceURI || null), (e = e.tagName), (t = Ys(t, e)));
      }
      (Y(Ct), Q(Ct, t));
    }
    function kr() {
      (Y(Ct), Y(Ei), Y(Ii));
    }
    function X0(e) {
      Rn(Ii.current);
      var t = Rn(Ct.current),
        n = Ys(t, e.type);
      t !== n && (Q(Ei, e), Q(Ct, n));
    }
    function rc(e) {
      Ei.current === e && (Y(Ct), Y(Ei));
    }
    var ee = hn(0);
    function aa(e) {
      for (var t = e; t !== null;) {
        if (t.tag === 13) {
          var n = t.memoizedState;
          if (n !== null && ((n = n.dehydrated), n === null || n.data === "$?" || n.data === "$!")) return t;
        } else if (t.tag === 19 && t.memoizedProps.revealOrder !== void 0) {
          if (t.flags & 128) return t;
        } else if (t.child !== null) {
          ((t.child.return = t), (t = t.child));
          continue;
        }
        if (t === e) break;
        for (; t.sibling === null;) {
          if (t.return === null || t.return === e) return null;
          t = t.return;
        }
        ((t.sibling.return = t.return), (t = t.sibling));
      }
      return null;
    }
    var Ms = [];
    function ic() {
      for (var e = 0; e < Ms.length; e++) Ms[e]._workInProgressVersionPrimary = null;
      Ms.length = 0;
    }
    var Fo = Dt.ReactCurrentDispatcher,
      Bs = Dt.ReactCurrentBatchConfig,
      Wn = 0,
      te = null,
      se = null,
      ce = null,
      sa = !1,
      fi = !1,
      xi = 0,
      xg = 0;
    function ve() {
      throw Error(P(321));
    }
    function oc(e, t) {
      if (t === null) return !1;
      for (var n = 0; n < t.length && n < e.length; n++) if (!st(e[n], t[n])) return !1;
      return !0;
    }
    function ac(e, t, n, r, i, o) {
      if (
        ((Wn = o),
        (te = t),
        (t.memoizedState = null),
        (t.updateQueue = null),
        (t.lanes = 0),
        (Fo.current = e === null || e.memoizedState === null ? Bg : Ng),
        (e = n(r, i)),
        fi)
      ) {
        o = 0;
        do {
          if (((fi = !1), (xi = 0), 25 <= o)) throw Error(P(301));
          ((o += 1), (ce = se = null), (t.updateQueue = null), (Fo.current = Dg), (e = n(r, i)));
        } while (fi);
      }
      if (((Fo.current = la), (t = se !== null && se.next !== null), (Wn = 0), (ce = se = te = null), (sa = !1), t))
        throw Error(P(300));
      return e;
    }
    function sc() {
      var e = xi !== 0;
      return ((xi = 0), e);
    }
    function vt() {
      var e = { memoizedState: null, baseState: null, baseQueue: null, queue: null, next: null };
      return (ce === null ? (te.memoizedState = ce = e) : (ce = ce.next = e), ce);
    }
    function Ye() {
      if (se === null) {
        var e = te.alternate;
        e = e !== null ? e.memoizedState : null;
      } else e = se.next;
      var t = ce === null ? te.memoizedState : ce.next;
      if (t !== null) ((ce = t), (se = e));
      else {
        if (e === null) throw Error(P(310));
        ((se = e),
          (e = {
            memoizedState: se.memoizedState,
            baseState: se.baseState,
            baseQueue: se.baseQueue,
            queue: se.queue,
            next: null,
          }),
          ce === null ? (te.memoizedState = ce = e) : (ce = ce.next = e));
      }
      return ce;
    }
    function Li(e, t) {
      return typeof t == "function" ? t(e) : t;
    }
    function Ns(e) {
      var t = Ye(),
        n = t.queue;
      if (n === null) throw Error(P(311));
      n.lastRenderedReducer = e;
      var r = se,
        i = r.baseQueue,
        o = n.pending;
      if (o !== null) {
        if (i !== null) {
          var s = i.next;
          ((i.next = o.next), (o.next = s));
        }
        ((r.baseQueue = i = o), (n.pending = null));
      }
      if (i !== null) {
        ((o = i.next), (r = r.baseState));
        var l = (s = null),
          c = null,
          h = o;
        do {
          var v = h.lane;
          if ((Wn & v) === v)
            (c !== null &&
              (c = c.next =
                { lane: 0, action: h.action, hasEagerState: h.hasEagerState, eagerState: h.eagerState, next: null }),
              (r = h.hasEagerState ? h.eagerState : e(r, h.action)));
          else {
            var A = { lane: v, action: h.action, hasEagerState: h.hasEagerState, eagerState: h.eagerState, next: null };
            (c === null ? ((l = c = A), (s = r)) : (c = c.next = A), (te.lanes |= v), (On |= v));
          }
          h = h.next;
        } while (h !== null && h !== o);
        (c === null ? (s = r) : (c.next = l),
          st(r, t.memoizedState) || (Re = !0),
          (t.memoizedState = r),
          (t.baseState = s),
          (t.baseQueue = c),
          (n.lastRenderedState = r));
      }
      if (((e = n.interleaved), e !== null)) {
        i = e;
        do ((o = i.lane), (te.lanes |= o), (On |= o), (i = i.next));
        while (i !== e);
      } else i === null && (n.lanes = 0);
      return [t.memoizedState, n.dispatch];
    }
    function Ds(e) {
      var t = Ye(),
        n = t.queue;
      if (n === null) throw Error(P(311));
      n.lastRenderedReducer = e;
      var r = n.dispatch,
        i = n.pending,
        o = t.memoizedState;
      if (i !== null) {
        n.pending = null;
        var s = (i = i.next);
        do ((o = e(o, s.action)), (s = s.next));
        while (s !== i);
        (st(o, t.memoizedState) || (Re = !0),
          (t.memoizedState = o),
          t.baseQueue === null && (t.baseState = o),
          (n.lastRenderedState = o));
      }
      return [o, r];
    }
    function Z0() {}
    function ef(e, t) {
      var n = te,
        r = Ye(),
        i = t(),
        o = !st(r.memoizedState, i);
      if (
        (o && ((r.memoizedState = i), (Re = !0)),
        (r = r.queue),
        lc(rf.bind(null, n, r, e), [e]),
        r.getSnapshot !== t || o || (ce !== null && ce.memoizedState.tag & 1))
      ) {
        if (((n.flags |= 2048), Ri(9, nf.bind(null, n, r, i, t), void 0, null), ue === null)) throw Error(P(349));
        Wn & 30 || tf(n, t, i);
      }
      return i;
    }
    function tf(e, t, n) {
      ((e.flags |= 16384),
        (e = { getSnapshot: t, value: n }),
        (t = te.updateQueue),
        t === null
          ? ((t = { lastEffect: null, stores: null }), (te.updateQueue = t), (t.stores = [e]))
          : ((n = t.stores), n === null ? (t.stores = [e]) : n.push(e)));
    }
    function nf(e, t, n, r) {
      ((t.value = n), (t.getSnapshot = r), of(t) && af(e));
    }
    function rf(e, t, n) {
      return n(function () {
        of(t) && af(e);
      });
    }
    function of(e) {
      var t = e.getSnapshot;
      e = e.value;
      try {
        var n = t();
        return !st(e, n);
      } catch {
        return !0;
      }
    }
    function af(e) {
      var t = Bt(e, 1);
      t !== null && at(t, e, 1, -1);
    }
    function Ed(e) {
      var t = vt();
      return (
        typeof e == "function" && (e = e()),
        (t.memoizedState = t.baseState = e),
        (e = {
          pending: null,
          interleaved: null,
          lanes: 0,
          dispatch: null,
          lastRenderedReducer: Li,
          lastRenderedState: e,
        }),
        (t.queue = e),
        (e = e.dispatch = Mg.bind(null, te, e)),
        [t.memoizedState, e]
      );
    }
    function Ri(e, t, n, r) {
      return (
        (e = { tag: e, create: t, destroy: n, deps: r, next: null }),
        (t = te.updateQueue),
        t === null
          ? ((t = { lastEffect: null, stores: null }), (te.updateQueue = t), (t.lastEffect = e.next = e))
          : ((n = t.lastEffect),
            n === null ? (t.lastEffect = e.next = e) : ((r = n.next), (n.next = e), (e.next = r), (t.lastEffect = e))),
        e
      );
    }
    function sf() {
      return Ye().memoizedState;
    }
    function Ho(e, t, n, r) {
      var i = vt();
      ((te.flags |= e), (i.memoizedState = Ri(1 | t, n, void 0, r === void 0 ? null : r)));
    }
    function ba(e, t, n, r) {
      var i = Ye();
      r = r === void 0 ? null : r;
      var o = void 0;
      if (se !== null) {
        var s = se.memoizedState;
        if (((o = s.destroy), r !== null && oc(r, s.deps))) {
          i.memoizedState = Ri(t, n, o, r);
          return;
        }
      }
      ((te.flags |= e), (i.memoizedState = Ri(1 | t, n, o, r)));
    }
    function Id(e, t) {
      return Ho(8390656, 8, e, t);
    }
    function lc(e, t) {
      return ba(2048, 8, e, t);
    }
    function lf(e, t) {
      return ba(4, 2, e, t);
    }
    function cf(e, t) {
      return ba(4, 4, e, t);
    }
    function uf(e, t) {
      if (typeof t == "function")
        return (
          (e = e()),
          t(e),
          function () {
            t(null);
          }
        );
      if (t != null)
        return (
          (e = e()),
          (t.current = e),
          function () {
            t.current = null;
          }
        );
    }
    function df(e, t, n) {
      return ((n = n != null ? n.concat([e]) : null), ba(4, 4, uf.bind(null, t, e), n));
    }
    function cc() {}
    function ff(e, t) {
      var n = Ye();
      t = t === void 0 ? null : t;
      var r = n.memoizedState;
      return r !== null && t !== null && oc(t, r[1]) ? r[0] : ((n.memoizedState = [e, t]), e);
    }
    function pf(e, t) {
      var n = Ye();
      t = t === void 0 ? null : t;
      var r = n.memoizedState;
      return r !== null && t !== null && oc(t, r[1]) ? r[0] : ((e = e()), (n.memoizedState = [e, t]), e);
    }
    function hf(e, t, n) {
      return Wn & 21
        ? (st(n, t) || ((n = v0()), (te.lanes |= n), (On |= n), (e.baseState = !0)), t)
        : (e.baseState && ((e.baseState = !1), (Re = !0)), (e.memoizedState = n));
    }
    function Lg(e, t) {
      var n = G;
      ((G = n !== 0 && 4 > n ? n : 4), e(!0));
      var r = Bs.transition;
      Bs.transition = {};
      try {
        (e(!1), t());
      } finally {
        ((G = n), (Bs.transition = r));
      }
    }
    function gf() {
      return Ye().memoizedState;
    }
    function Rg(e, t, n) {
      var r = cn(e);
      if (((n = { lane: r, action: n, hasEagerState: !1, eagerState: null, next: null }), mf(e))) yf(t, n);
      else if (((n = J0(e, t, n, r)), n !== null)) {
        var i = Pe();
        (at(n, e, r, i), vf(n, t, r));
      }
    }
    function Mg(e, t, n) {
      var r = cn(e),
        i = { lane: r, action: n, hasEagerState: !1, eagerState: null, next: null };
      if (mf(e)) yf(t, i);
      else {
        var o = e.alternate;
        if (e.lanes === 0 && (o === null || o.lanes === 0) && ((o = t.lastRenderedReducer), o !== null))
          try {
            var s = t.lastRenderedState,
              l = o(s, n);
            if (((i.hasEagerState = !0), (i.eagerState = l), st(l, s))) {
              var c = t.interleaved;
              (c === null ? ((i.next = i), ec(t)) : ((i.next = c.next), (c.next = i)), (t.interleaved = i));
              return;
            }
          } catch {
          } finally {
          }
        ((n = J0(e, t, i, r)), n !== null && ((i = Pe()), at(n, e, r, i), vf(n, t, r)));
      }
    }
    function mf(e) {
      var t = e.alternate;
      return e === te || (t !== null && t === te);
    }
    function yf(e, t) {
      fi = sa = !0;
      var n = e.pending;
      (n === null ? (t.next = t) : ((t.next = n.next), (n.next = t)), (e.pending = t));
    }
    function vf(e, t, n) {
      if (n & 4194240) {
        var r = t.lanes;
        ((r &= e.pendingLanes), (n |= r), (t.lanes = n), _l(e, n));
      }
    }
    var la = {
        readContext: Ke,
        useCallback: ve,
        useContext: ve,
        useEffect: ve,
        useImperativeHandle: ve,
        useInsertionEffect: ve,
        useLayoutEffect: ve,
        useMemo: ve,
        useReducer: ve,
        useRef: ve,
        useState: ve,
        useDebugValue: ve,
        useDeferredValue: ve,
        useTransition: ve,
        useMutableSource: ve,
        useSyncExternalStore: ve,
        useId: ve,
        unstable_isNewReconciler: !1,
      },
      Bg = {
        readContext: Ke,
        useCallback: function (e, t) {
          return ((vt().memoizedState = [e, t === void 0 ? null : t]), e);
        },
        useContext: Ke,
        useEffect: Id,
        useImperativeHandle: function (e, t, n) {
          return ((n = n != null ? n.concat([e]) : null), Ho(4194308, 4, uf.bind(null, t, e), n));
        },
        useLayoutEffect: function (e, t) {
          return Ho(4194308, 4, e, t);
        },
        useInsertionEffect: function (e, t) {
          return Ho(4, 2, e, t);
        },
        useMemo: function (e, t) {
          var n = vt();
          return ((t = t === void 0 ? null : t), (e = e()), (n.memoizedState = [e, t]), e);
        },
        useReducer: function (e, t, n) {
          var r = vt();
          return (
            (t = n !== void 0 ? n(t) : t),
            (r.memoizedState = r.baseState = t),
            (e = {
              pending: null,
              interleaved: null,
              lanes: 0,
              dispatch: null,
              lastRenderedReducer: e,
              lastRenderedState: t,
            }),
            (r.queue = e),
            (e = e.dispatch = Rg.bind(null, te, e)),
            [r.memoizedState, e]
          );
        },
        useRef: function (e) {
          var t = vt();
          return ((e = { current: e }), (t.memoizedState = e));
        },
        useState: Ed,
        useDebugValue: cc,
        useDeferredValue: function (e) {
          return (vt().memoizedState = e);
        },
        useTransition: function () {
          var e = Ed(!1),
            t = e[0];
          return ((e = Lg.bind(null, e[1])), (vt().memoizedState = e), [t, e]);
        },
        useMutableSource: function () {},
        useSyncExternalStore: function (e, t, n) {
          var r = te,
            i = vt();
          if (q) {
            if (n === void 0) throw Error(P(407));
            n = n();
          } else {
            if (((n = t()), ue === null)) throw Error(P(349));
            Wn & 30 || tf(r, t, n);
          }
          i.memoizedState = n;
          var o = { value: n, getSnapshot: t };
          return (
            (i.queue = o),
            Id(rf.bind(null, r, o, e), [e]),
            (r.flags |= 2048),
            Ri(9, nf.bind(null, r, o, n, t), void 0, null),
            n
          );
        },
        useId: function () {
          var e = vt(),
            t = ue.identifierPrefix;
          if (q) {
            var n = xt,
              r = It;
            ((n = (r & ~(1 << (32 - ot(r) - 1))).toString(32) + n),
              (t = ":" + t + "R" + n),
              (n = xi++),
              0 < n && (t += "H" + n.toString(32)),
              (t += ":"));
          } else ((n = xg++), (t = ":" + t + "r" + n.toString(32) + ":"));
          return (e.memoizedState = t);
        },
        unstable_isNewReconciler: !1,
      },
      Ng = {
        readContext: Ke,
        useCallback: ff,
        useContext: Ke,
        useEffect: lc,
        useImperativeHandle: df,
        useInsertionEffect: lf,
        useLayoutEffect: cf,
        useMemo: pf,
        useReducer: Ns,
        useRef: sf,
        useState: function () {
          return Ns(Li);
        },
        useDebugValue: cc,
        useDeferredValue: function (e) {
          var t = Ye();
          return hf(t, se.memoizedState, e);
        },
        useTransition: function () {
          var e = Ns(Li)[0],
            t = Ye().memoizedState;
          return [e, t];
        },
        useMutableSource: Z0,
        useSyncExternalStore: ef,
        useId: gf,
        unstable_isNewReconciler: !1,
      },
      Dg = {
        readContext: Ke,
        useCallback: ff,
        useContext: Ke,
        useEffect: lc,
        useImperativeHandle: df,
        useInsertionEffect: lf,
        useLayoutEffect: cf,
        useMemo: pf,
        useReducer: Ds,
        useRef: sf,
        useState: function () {
          return Ds(Li);
        },
        useDebugValue: cc,
        useDeferredValue: function (e) {
          var t = Ye();
          return se === null ? (t.memoizedState = e) : hf(t, se.memoizedState, e);
        },
        useTransition: function () {
          var e = Ds(Li)[0],
            t = Ye().memoizedState;
          return [e, t];
        },
        useMutableSource: Z0,
        useSyncExternalStore: ef,
        useId: gf,
        unstable_isNewReconciler: !1,
      };
    function nt(e, t) {
      if (e && e.defaultProps) {
        ((t = ne({}, t)), (e = e.defaultProps));
        for (var n in e) t[n] === void 0 && (t[n] = e[n]);
        return t;
      }
      return t;
    }
    function ml(e, t, n, r) {
      ((t = e.memoizedState),
        (n = n(r, t)),
        (n = n == null ? t : ne({}, t, n)),
        (e.memoizedState = n),
        e.lanes === 0 && (e.updateQueue.baseState = n));
    }
    var Ca = {
      isMounted: function (e) {
        return (e = e._reactInternals) ? _n(e) === e : !1;
      },
      enqueueSetState: function (e, t, n) {
        e = e._reactInternals;
        var r = Pe(),
          i = cn(e),
          o = Lt(r, i);
        ((o.payload = t),
          n != null && (o.callback = n),
          (t = sn(e, o, i)),
          t !== null && (at(t, e, i, r), Oo(t, e, i)));
      },
      enqueueReplaceState: function (e, t, n) {
        e = e._reactInternals;
        var r = Pe(),
          i = cn(e),
          o = Lt(r, i);
        ((o.tag = 1),
          (o.payload = t),
          n != null && (o.callback = n),
          (t = sn(e, o, i)),
          t !== null && (at(t, e, i, r), Oo(t, e, i)));
      },
      enqueueForceUpdate: function (e, t) {
        e = e._reactInternals;
        var n = Pe(),
          r = cn(e),
          i = Lt(n, r);
        ((i.tag = 2), t != null && (i.callback = t), (t = sn(e, i, r)), t !== null && (at(t, e, r, n), Oo(t, e, r)));
      },
    };
    function xd(e, t, n, r, i, o, s) {
      return (
        (e = e.stateNode),
        typeof e.shouldComponentUpdate == "function"
          ? e.shouldComponentUpdate(r, o, s)
          : t.prototype && t.prototype.isPureReactComponent
            ? !wi(n, r) || !wi(i, o)
            : !0
      );
    }
    function Af(e, t, n) {
      var r = !1,
        i = fn,
        o = t.contextType;
      return (
        typeof o == "object" && o !== null
          ? (o = Ke(o))
          : ((i = Be(t) ? Nn : Ce.current), (r = t.contextTypes), (o = (r = r != null) ? Sr(e, i) : fn)),
        (t = new t(n, o)),
        (e.memoizedState = t.state !== null && t.state !== void 0 ? t.state : null),
        (t.updater = Ca),
        (e.stateNode = t),
        (t._reactInternals = e),
        r &&
          ((e = e.stateNode),
          (e.__reactInternalMemoizedUnmaskedChildContext = i),
          (e.__reactInternalMemoizedMaskedChildContext = o)),
        t
      );
    }
    function Ld(e, t, n, r) {
      ((e = t.state),
        typeof t.componentWillReceiveProps == "function" && t.componentWillReceiveProps(n, r),
        typeof t.UNSAFE_componentWillReceiveProps == "function" && t.UNSAFE_componentWillReceiveProps(n, r),
        t.state !== e && Ca.enqueueReplaceState(t, t.state, null));
    }
    function yl(e, t, n, r) {
      var i = e.stateNode;
      ((i.props = n), (i.state = e.memoizedState), (i.refs = {}), tc(e));
      var o = t.contextType;
      (typeof o == "object" && o !== null
        ? (i.context = Ke(o))
        : ((o = Be(t) ? Nn : Ce.current), (i.context = Sr(e, o))),
        (i.state = e.memoizedState),
        (o = t.getDerivedStateFromProps),
        typeof o == "function" && (ml(e, t, o, n), (i.state = e.memoizedState)),
        typeof t.getDerivedStateFromProps == "function" ||
          typeof i.getSnapshotBeforeUpdate == "function" ||
          (typeof i.UNSAFE_componentWillMount != "function" && typeof i.componentWillMount != "function") ||
          ((t = i.state),
          typeof i.componentWillMount == "function" && i.componentWillMount(),
          typeof i.UNSAFE_componentWillMount == "function" && i.UNSAFE_componentWillMount(),
          t !== i.state && Ca.enqueueReplaceState(i, i.state, null),
          oa(e, n, i, r),
          (i.state = e.memoizedState)),
        typeof i.componentDidMount == "function" && (e.flags |= 4194308));
    }
    function Tr(e, t) {
      try {
        var n = "",
          r = t;
        do ((n += dh(r)), (r = r.return));
        while (r);
        var i = n;
      } catch (o) {
        i =
          `
Error generating stack: ` +
          o.message +
          `
` +
          o.stack;
      }
      return { value: e, source: t, stack: i, digest: null };
    }
    function Ws(e, t, n) {
      return { value: e, source: null, stack: n ?? null, digest: t ?? null };
    }
    function vl(e, t) {
      try {
        console.error(t.value);
      } catch (n) {
        setTimeout(function () {
          throw n;
        });
      }
    }
    var Wg = typeof WeakMap == "function" ? WeakMap : Map;
    function bf(e, t, n) {
      ((n = Lt(-1, n)), (n.tag = 3), (n.payload = { element: null }));
      var r = t.value;
      return (
        (n.callback = function () {
          (ua || ((ua = !0), (Il = r)), vl(e, t));
        }),
        n
      );
    }
    function Cf(e, t, n) {
      ((n = Lt(-1, n)), (n.tag = 3));
      var r = e.type.getDerivedStateFromError;
      if (typeof r == "function") {
        var i = t.value;
        ((n.payload = function () {
          return r(i);
        }),
          (n.callback = function () {
            vl(e, t);
          }));
      }
      var o = e.stateNode;
      return (
        o !== null &&
          typeof o.componentDidCatch == "function" &&
          (n.callback = function () {
            (vl(e, t), typeof r != "function" && (ln === null ? (ln = new Set([this])) : ln.add(this)));
            var s = t.stack;
            this.componentDidCatch(t.value, { componentStack: s !== null ? s : "" });
          }),
        n
      );
    }
    function Rd(e, t, n) {
      var r = e.pingCache;
      if (r === null) {
        r = e.pingCache = new Wg();
        var i = new Set();
        r.set(t, i);
      } else ((i = r.get(t)), i === void 0 && ((i = new Set()), r.set(t, i)));
      i.has(n) || (i.add(n), (e = Jg.bind(null, e, t, n)), t.then(e, e));
    }
    function Md(e) {
      do {
        var t;
        if (((t = e.tag === 13) && ((t = e.memoizedState), (t = t !== null ? t.dehydrated !== null : !0)), t)) return e;
        e = e.return;
      } while (e !== null);
      return null;
    }
    function Bd(e, t, n, r, i) {
      return e.mode & 1
        ? ((e.flags |= 65536), (e.lanes = i), e)
        : (e === t
            ? (e.flags |= 65536)
            : ((e.flags |= 128),
              (n.flags |= 131072),
              (n.flags &= -52805),
              n.tag === 1 && (n.alternate === null ? (n.tag = 17) : ((t = Lt(-1, 1)), (t.tag = 2), sn(n, t, 1))),
              (n.lanes |= 1)),
          e);
    }
    var Og = Dt.ReactCurrentOwner,
      Re = !1;
    function we(e, t, n, r) {
      t.child = e === null ? Y0(t, null, n, r) : Pr(t, e.child, n, r);
    }
    function Nd(e, t, n, r, i) {
      n = n.render;
      var o = t.ref;
      return (
        Ar(t, i),
        (r = ac(e, t, n, r, o, i)),
        (n = sc()),
        e !== null && !Re
          ? ((t.updateQueue = e.updateQueue), (t.flags &= -2053), (e.lanes &= ~i), Nt(e, t, i))
          : (q && n && Kl(t), (t.flags |= 1), we(e, t, r, i), t.child)
      );
    }
    function Dd(e, t, n, r, i) {
      if (e === null) {
        var o = n.type;
        return typeof o == "function" &&
          !yc(o) &&
          o.defaultProps === void 0 &&
          n.compare === null &&
          n.defaultProps === void 0
          ? ((t.tag = 15), (t.type = o), Sf(e, t, o, r, i))
          : ((e = Uo(n.type, null, r, t, t.mode, i)), (e.ref = t.ref), (e.return = t), (t.child = e));
      }
      if (((o = e.child), !(e.lanes & i))) {
        var s = o.memoizedProps;
        if (((n = n.compare), (n = n !== null ? n : wi), n(s, r) && e.ref === t.ref)) return Nt(e, t, i);
      }
      return ((t.flags |= 1), (e = un(o, r)), (e.ref = t.ref), (e.return = t), (t.child = e));
    }
    function Sf(e, t, n, r, i) {
      if (e !== null) {
        var o = e.memoizedProps;
        if (wi(o, r) && e.ref === t.ref)
          if (((Re = !1), (t.pendingProps = r = o), (e.lanes & i) !== 0)) e.flags & 131072 && (Re = !0);
          else return ((t.lanes = e.lanes), Nt(e, t, i));
      }
      return Al(e, t, n, r, i);
    }
    function wf(e, t, n) {
      var r = t.pendingProps,
        i = r.children,
        o = e !== null ? e.memoizedState : null;
      if (r.mode === "hidden")
        if (!(t.mode & 1))
          ((t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }), Q(hr, We), (We |= n));
        else {
          if (!(n & 1073741824))
            return (
              (e = o !== null ? o.baseLanes | n : n),
              (t.lanes = t.childLanes = 1073741824),
              (t.memoizedState = { baseLanes: e, cachePool: null, transitions: null }),
              (t.updateQueue = null),
              Q(hr, We),
              (We |= e),
              null
            );
          ((t.memoizedState = { baseLanes: 0, cachePool: null, transitions: null }),
            (r = o !== null ? o.baseLanes : n),
            Q(hr, We),
            (We |= r));
        }
      else (o !== null ? ((r = o.baseLanes | n), (t.memoizedState = null)) : (r = n), Q(hr, We), (We |= r));
      return (we(e, t, i, n), t.child);
    }
    function Pf(e, t) {
      var n = t.ref;
      ((e === null && n !== null) || (e !== null && e.ref !== n)) && ((t.flags |= 512), (t.flags |= 2097152));
    }
    function Al(e, t, n, r, i) {
      var o = Be(n) ? Nn : Ce.current;
      return (
        (o = Sr(t, o)),
        Ar(t, i),
        (n = ac(e, t, n, r, o, i)),
        (r = sc()),
        e !== null && !Re
          ? ((t.updateQueue = e.updateQueue), (t.flags &= -2053), (e.lanes &= ~i), Nt(e, t, i))
          : (q && r && Kl(t), (t.flags |= 1), we(e, t, n, i), t.child)
      );
    }
    function Wd(e, t, n, r, i) {
      if (Be(n)) {
        var o = !0;
        ea(t);
      } else o = !1;
      if ((Ar(t, i), t.stateNode === null)) (_o(e, t), Af(t, n, r), yl(t, n, r, i), (r = !0));
      else if (e === null) {
        var s = t.stateNode,
          l = t.memoizedProps;
        s.props = l;
        var c = s.context,
          h = n.contextType;
        typeof h == "object" && h !== null ? (h = Ke(h)) : ((h = Be(n) ? Nn : Ce.current), (h = Sr(t, h)));
        var v = n.getDerivedStateFromProps,
          A = typeof v == "function" || typeof s.getSnapshotBeforeUpdate == "function";
        (A ||
          (typeof s.UNSAFE_componentWillReceiveProps != "function" &&
            typeof s.componentWillReceiveProps != "function") ||
          ((l !== r || c !== h) && Ld(t, s, r, h)),
          (qt = !1));
        var y = t.memoizedState;
        ((s.state = y),
          oa(t, r, s, i),
          (c = t.memoizedState),
          l !== r || y !== c || Me.current || qt
            ? (typeof v == "function" && (ml(t, n, v, r), (c = t.memoizedState)),
              (l = qt || xd(t, n, l, r, y, c, h))
                ? (A ||
                    (typeof s.UNSAFE_componentWillMount != "function" && typeof s.componentWillMount != "function") ||
                    (typeof s.componentWillMount == "function" && s.componentWillMount(),
                    typeof s.UNSAFE_componentWillMount == "function" && s.UNSAFE_componentWillMount()),
                  typeof s.componentDidMount == "function" && (t.flags |= 4194308))
                : (typeof s.componentDidMount == "function" && (t.flags |= 4194308),
                  (t.memoizedProps = r),
                  (t.memoizedState = c)),
              (s.props = r),
              (s.state = c),
              (s.context = h),
              (r = l))
            : (typeof s.componentDidMount == "function" && (t.flags |= 4194308), (r = !1)));
      } else {
        ((s = t.stateNode),
          q0(e, t),
          (l = t.memoizedProps),
          (h = t.type === t.elementType ? l : nt(t.type, l)),
          (s.props = h),
          (A = t.pendingProps),
          (y = s.context),
          (c = n.contextType),
          typeof c == "object" && c !== null ? (c = Ke(c)) : ((c = Be(n) ? Nn : Ce.current), (c = Sr(t, c))));
        var E = n.getDerivedStateFromProps;
        ((v = typeof E == "function" || typeof s.getSnapshotBeforeUpdate == "function") ||
          (typeof s.UNSAFE_componentWillReceiveProps != "function" &&
            typeof s.componentWillReceiveProps != "function") ||
          ((l !== A || y !== c) && Ld(t, s, r, c)),
          (qt = !1),
          (y = t.memoizedState),
          (s.state = y),
          oa(t, r, s, i));
        var b = t.memoizedState;
        l !== A || y !== b || Me.current || qt
          ? (typeof E == "function" && (ml(t, n, E, r), (b = t.memoizedState)),
            (h = qt || xd(t, n, h, r, y, b, c) || !1)
              ? (v ||
                  (typeof s.UNSAFE_componentWillUpdate != "function" && typeof s.componentWillUpdate != "function") ||
                  (typeof s.componentWillUpdate == "function" && s.componentWillUpdate(r, b, c),
                  typeof s.UNSAFE_componentWillUpdate == "function" && s.UNSAFE_componentWillUpdate(r, b, c)),
                typeof s.componentDidUpdate == "function" && (t.flags |= 4),
                typeof s.getSnapshotBeforeUpdate == "function" && (t.flags |= 1024))
              : (typeof s.componentDidUpdate != "function" ||
                  (l === e.memoizedProps && y === e.memoizedState) ||
                  (t.flags |= 4),
                typeof s.getSnapshotBeforeUpdate != "function" ||
                  (l === e.memoizedProps && y === e.memoizedState) ||
                  (t.flags |= 1024),
                (t.memoizedProps = r),
                (t.memoizedState = b)),
            (s.props = r),
            (s.state = b),
            (s.context = c),
            (r = h))
          : (typeof s.componentDidUpdate != "function" ||
              (l === e.memoizedProps && y === e.memoizedState) ||
              (t.flags |= 4),
            typeof s.getSnapshotBeforeUpdate != "function" ||
              (l === e.memoizedProps && y === e.memoizedState) ||
              (t.flags |= 1024),
            (r = !1));
      }
      return bl(e, t, n, r, o, i);
    }
    function bl(e, t, n, r, i, o) {
      Pf(e, t);
      var s = (t.flags & 128) !== 0;
      if (!r && !s) return (i && Cd(t, n, !1), Nt(e, t, o));
      ((r = t.stateNode), (Og.current = t));
      var l = s && typeof n.getDerivedStateFromError != "function" ? null : r.render();
      return (
        (t.flags |= 1),
        e !== null && s ? ((t.child = Pr(t, e.child, null, o)), (t.child = Pr(t, null, l, o))) : we(e, t, l, o),
        (t.memoizedState = r.state),
        i && Cd(t, n, !0),
        t.child
      );
    }
    function kf(e) {
      var t = e.stateNode;
      (t.pendingContext ? bd(e, t.pendingContext, t.pendingContext !== t.context) : t.context && bd(e, t.context, !1),
        nc(e, t.containerInfo));
    }
    function Od(e, t, n, r, i) {
      return (wr(), Jl(i), (t.flags |= 256), we(e, t, n, r), t.child);
    }
    var Cl = { dehydrated: null, treeContext: null, retryLane: 0 };
    function Sl(e) {
      return { baseLanes: e, cachePool: null, transitions: null };
    }
    function Tf(e, t, n) {
      var r = t.pendingProps,
        i = ee.current,
        o = !1,
        s = (t.flags & 128) !== 0,
        l;
      if (
        ((l = s) || (l = e !== null && e.memoizedState === null ? !1 : (i & 2) !== 0),
        l ? ((o = !0), (t.flags &= -129)) : (e === null || e.memoizedState !== null) && (i |= 1),
        Q(ee, i & 1),
        e === null)
      )
        return (
          hl(t),
          (e = t.memoizedState),
          e !== null && ((e = e.dehydrated), e !== null)
            ? (t.mode & 1 ? (e.data === "$!" ? (t.lanes = 8) : (t.lanes = 1073741824)) : (t.lanes = 1), null)
            : ((s = r.children),
              (e = r.fallback),
              o
                ? ((r = t.mode),
                  (o = t.child),
                  (s = { mode: "hidden", children: s }),
                  !(r & 1) && o !== null ? ((o.childLanes = 0), (o.pendingProps = s)) : (o = Pa(s, r, 0, null)),
                  (e = Bn(e, r, n, null)),
                  (o.return = t),
                  (e.return = t),
                  (o.sibling = e),
                  (t.child = o),
                  (t.child.memoizedState = Sl(n)),
                  (t.memoizedState = Cl),
                  e)
                : uc(t, s))
        );
      if (((i = e.memoizedState), i !== null && ((l = i.dehydrated), l !== null))) return Fg(e, t, s, r, l, i, n);
      if (o) {
        ((o = r.fallback), (s = t.mode), (i = e.child), (l = i.sibling));
        var c = { mode: "hidden", children: r.children };
        return (
          !(s & 1) && t.child !== i
            ? ((r = t.child), (r.childLanes = 0), (r.pendingProps = c), (t.deletions = null))
            : ((r = un(i, c)), (r.subtreeFlags = i.subtreeFlags & 14680064)),
          l !== null ? (o = un(l, o)) : ((o = Bn(o, s, n, null)), (o.flags |= 2)),
          (o.return = t),
          (r.return = t),
          (r.sibling = o),
          (t.child = r),
          (r = o),
          (o = t.child),
          (s = e.child.memoizedState),
          (s = s === null ? Sl(n) : { baseLanes: s.baseLanes | n, cachePool: null, transitions: s.transitions }),
          (o.memoizedState = s),
          (o.childLanes = e.childLanes & ~n),
          (t.memoizedState = Cl),
          r
        );
      }
      return (
        (o = e.child),
        (e = o.sibling),
        (r = un(o, { mode: "visible", children: r.children })),
        !(t.mode & 1) && (r.lanes = n),
        (r.return = t),
        (r.sibling = null),
        e !== null && ((n = t.deletions), n === null ? ((t.deletions = [e]), (t.flags |= 16)) : n.push(e)),
        (t.child = r),
        (t.memoizedState = null),
        r
      );
    }
    function uc(e, t) {
      return ((t = Pa({ mode: "visible", children: t }, e.mode, 0, null)), (t.return = e), (e.child = t));
    }
    function Ro(e, t, n, r) {
      return (
        r !== null && Jl(r),
        Pr(t, e.child, null, n),
        (e = uc(t, t.pendingProps.children)),
        (e.flags |= 2),
        (t.memoizedState = null),
        e
      );
    }
    function Fg(e, t, n, r, i, o, s) {
      if (n)
        return t.flags & 256
          ? ((t.flags &= -257), (r = Ws(Error(P(422)))), Ro(e, t, s, r))
          : t.memoizedState !== null
            ? ((t.child = e.child), (t.flags |= 128), null)
            : ((o = r.fallback),
              (i = t.mode),
              (r = Pa({ mode: "visible", children: r.children }, i, 0, null)),
              (o = Bn(o, i, s, null)),
              (o.flags |= 2),
              (r.return = t),
              (o.return = t),
              (r.sibling = o),
              (t.child = r),
              t.mode & 1 && Pr(t, e.child, null, s),
              (t.child.memoizedState = Sl(s)),
              (t.memoizedState = Cl),
              o);
      if (!(t.mode & 1)) return Ro(e, t, s, null);
      if (i.data === "$!") {
        if (((r = i.nextSibling && i.nextSibling.dataset), r)) var l = r.dgst;
        return ((r = l), (o = Error(P(419))), (r = Ws(o, r, void 0)), Ro(e, t, s, r));
      }
      if (((l = (s & e.childLanes) !== 0), Re || l)) {
        if (((r = ue), r !== null)) {
          switch (s & -s) {
            case 4:
              i = 2;
              break;
            case 16:
              i = 8;
              break;
            case 64:
            case 128:
            case 256:
            case 512:
            case 1024:
            case 2048:
            case 4096:
            case 8192:
            case 16384:
            case 32768:
            case 65536:
            case 131072:
            case 262144:
            case 524288:
            case 1048576:
            case 2097152:
            case 4194304:
            case 8388608:
            case 16777216:
            case 33554432:
            case 67108864:
              i = 32;
              break;
            case 536870912:
              i = 268435456;
              break;
            default:
              i = 0;
          }
          ((i = i & (r.suspendedLanes | s) ? 0 : i),
            i !== 0 && i !== o.retryLane && ((o.retryLane = i), Bt(e, i), at(r, e, i, -1)));
        }
        return (mc(), (r = Ws(Error(P(421)))), Ro(e, t, s, r));
      }
      return i.data === "$?"
        ? ((t.flags |= 128), (t.child = e.child), (t = qg.bind(null, e)), (i._reactRetry = t), null)
        : ((e = o.treeContext),
          (Oe = an(i.nextSibling)),
          (Fe = t),
          (q = !0),
          (it = null),
          e !== null && ((je[Ve++] = It), (je[Ve++] = xt), (je[Ve++] = Dn), (It = e.id), (xt = e.overflow), (Dn = t)),
          (t = uc(t, r.children)),
          (t.flags |= 4096),
          t);
    }
    function Fd(e, t, n) {
      e.lanes |= t;
      var r = e.alternate;
      (r !== null && (r.lanes |= t), gl(e.return, t, n));
    }
    function Os(e, t, n, r, i) {
      var o = e.memoizedState;
      o === null
        ? (e.memoizedState = { isBackwards: t, rendering: null, renderingStartTime: 0, last: r, tail: n, tailMode: i })
        : ((o.isBackwards = t),
          (o.rendering = null),
          (o.renderingStartTime = 0),
          (o.last = r),
          (o.tail = n),
          (o.tailMode = i));
    }
    function Ef(e, t, n) {
      var r = t.pendingProps,
        i = r.revealOrder,
        o = r.tail;
      if ((we(e, t, r.children, n), (r = ee.current), r & 2)) ((r = (r & 1) | 2), (t.flags |= 128));
      else {
        if (e !== null && e.flags & 128)
          e: for (e = t.child; e !== null;) {
            if (e.tag === 13) e.memoizedState !== null && Fd(e, n, t);
            else if (e.tag === 19) Fd(e, n, t);
            else if (e.child !== null) {
              ((e.child.return = e), (e = e.child));
              continue;
            }
            if (e === t) break e;
            for (; e.sibling === null;) {
              if (e.return === null || e.return === t) break e;
              e = e.return;
            }
            ((e.sibling.return = e.return), (e = e.sibling));
          }
        r &= 1;
      }
      if ((Q(ee, r), !(t.mode & 1))) t.memoizedState = null;
      else
        switch (i) {
          case "forwards":
            for (n = t.child, i = null; n !== null;)
              ((e = n.alternate), e !== null && aa(e) === null && (i = n), (n = n.sibling));
            ((n = i),
              n === null ? ((i = t.child), (t.child = null)) : ((i = n.sibling), (n.sibling = null)),
              Os(t, !1, i, n, o));
            break;
          case "backwards":
            for (n = null, i = t.child, t.child = null; i !== null;) {
              if (((e = i.alternate), e !== null && aa(e) === null)) {
                t.child = i;
                break;
              }
              ((e = i.sibling), (i.sibling = n), (n = i), (i = e));
            }
            Os(t, !0, n, null, o);
            break;
          case "together":
            Os(t, !1, null, null, void 0);
            break;
          default:
            t.memoizedState = null;
        }
      return t.child;
    }
    function _o(e, t) {
      !(t.mode & 1) && e !== null && ((e.alternate = null), (t.alternate = null), (t.flags |= 2));
    }
    function Nt(e, t, n) {
      if ((e !== null && (t.dependencies = e.dependencies), (On |= t.lanes), !(n & t.childLanes))) return null;
      if (e !== null && t.child !== e.child) throw Error(P(153));
      if (t.child !== null) {
        for (e = t.child, n = un(e, e.pendingProps), t.child = n, n.return = t; e.sibling !== null;)
          ((e = e.sibling), (n = n.sibling = un(e, e.pendingProps)), (n.return = t));
        n.sibling = null;
      }
      return t.child;
    }
    function Hg(e, t, n) {
      switch (t.tag) {
        case 3:
          (kf(t), wr());
          break;
        case 5:
          X0(t);
          break;
        case 1:
          Be(t.type) && ea(t);
          break;
        case 4:
          nc(t, t.stateNode.containerInfo);
          break;
        case 10:
          var r = t.type._context,
            i = t.memoizedProps.value;
          (Q(ra, r._currentValue), (r._currentValue = i));
          break;
        case 13:
          if (((r = t.memoizedState), r !== null))
            return r.dehydrated !== null
              ? (Q(ee, ee.current & 1), (t.flags |= 128), null)
              : n & t.child.childLanes
                ? Tf(e, t, n)
                : (Q(ee, ee.current & 1), (e = Nt(e, t, n)), e !== null ? e.sibling : null);
          Q(ee, ee.current & 1);
          break;
        case 19:
          if (((r = (n & t.childLanes) !== 0), e.flags & 128)) {
            if (r) return Ef(e, t, n);
            t.flags |= 128;
          }
          if (
            ((i = t.memoizedState),
            i !== null && ((i.rendering = null), (i.tail = null), (i.lastEffect = null)),
            Q(ee, ee.current),
            r)
          )
            break;
          return null;
        case 22:
        case 23:
          return ((t.lanes = 0), wf(e, t, n));
      }
      return Nt(e, t, n);
    }
    var If, wl, xf, Lf;
    If = function (e, t) {
      for (var n = t.child; n !== null;) {
        if (n.tag === 5 || n.tag === 6) e.appendChild(n.stateNode);
        else if (n.tag !== 4 && n.child !== null) {
          ((n.child.return = n), (n = n.child));
          continue;
        }
        if (n === t) break;
        for (; n.sibling === null;) {
          if (n.return === null || n.return === t) return;
          n = n.return;
        }
        ((n.sibling.return = n.return), (n = n.sibling));
      }
    };
    wl = function () {};
    xf = function (e, t, n, r) {
      var i = e.memoizedProps;
      if (i !== r) {
        ((e = t.stateNode), Rn(Ct.current));
        var o = null;
        switch (n) {
          case "input":
            ((i = Vs(e, i)), (r = Vs(e, r)), (o = []));
            break;
          case "select":
            ((i = ne({}, i, { value: void 0 })), (r = ne({}, r, { value: void 0 })), (o = []));
            break;
          case "textarea":
            ((i = Ks(e, i)), (r = Ks(e, r)), (o = []));
            break;
          default:
            typeof i.onClick != "function" && typeof r.onClick == "function" && (e.onclick = Xo);
        }
        Js(n, r);
        var s;
        n = null;
        for (h in i)
          if (!r.hasOwnProperty(h) && i.hasOwnProperty(h) && i[h] != null)
            if (h === "style") {
              var l = i[h];
              for (s in l) l.hasOwnProperty(s) && (n || (n = {}), (n[s] = ""));
            } else
              h !== "dangerouslySetInnerHTML" &&
                h !== "children" &&
                h !== "suppressContentEditableWarning" &&
                h !== "suppressHydrationWarning" &&
                h !== "autoFocus" &&
                (mi.hasOwnProperty(h) ? o || (o = []) : (o = o || []).push(h, null));
        for (h in r) {
          var c = r[h];
          if (((l = i?.[h]), r.hasOwnProperty(h) && c !== l && (c != null || l != null)))
            if (h === "style")
              if (l) {
                for (s in l) !l.hasOwnProperty(s) || (c && c.hasOwnProperty(s)) || (n || (n = {}), (n[s] = ""));
                for (s in c) c.hasOwnProperty(s) && l[s] !== c[s] && (n || (n = {}), (n[s] = c[s]));
              } else (n || (o || (o = []), o.push(h, n)), (n = c));
            else
              h === "dangerouslySetInnerHTML"
                ? ((c = c ? c.__html : void 0),
                  (l = l ? l.__html : void 0),
                  c != null && l !== c && (o = o || []).push(h, c))
                : h === "children"
                  ? (typeof c != "string" && typeof c != "number") || (o = o || []).push(h, "" + c)
                  : h !== "suppressContentEditableWarning" &&
                    h !== "suppressHydrationWarning" &&
                    (mi.hasOwnProperty(h)
                      ? (c != null && h === "onScroll" && K("scroll", e), o || l === c || (o = []))
                      : (o = o || []).push(h, c));
        }
        n && (o = o || []).push("style", n);
        var h = o;
        (t.updateQueue = h) && (t.flags |= 4);
      }
    };
    Lf = function (e, t, n, r) {
      n !== r && (t.flags |= 4);
    };
    function ei(e, t) {
      if (!q)
        switch (e.tailMode) {
          case "hidden":
            t = e.tail;
            for (var n = null; t !== null;) (t.alternate !== null && (n = t), (t = t.sibling));
            n === null ? (e.tail = null) : (n.sibling = null);
            break;
          case "collapsed":
            n = e.tail;
            for (var r = null; n !== null;) (n.alternate !== null && (r = n), (n = n.sibling));
            r === null ? (t || e.tail === null ? (e.tail = null) : (e.tail.sibling = null)) : (r.sibling = null);
        }
    }
    function Ae(e) {
      var t = e.alternate !== null && e.alternate.child === e.child,
        n = 0,
        r = 0;
      if (t)
        for (var i = e.child; i !== null;)
          ((n |= i.lanes | i.childLanes),
            (r |= i.subtreeFlags & 14680064),
            (r |= i.flags & 14680064),
            (i.return = e),
            (i = i.sibling));
      else
        for (i = e.child; i !== null;)
          ((n |= i.lanes | i.childLanes), (r |= i.subtreeFlags), (r |= i.flags), (i.return = e), (i = i.sibling));
      return ((e.subtreeFlags |= r), (e.childLanes = n), t);
    }
    function _g(e, t, n) {
      var r = t.pendingProps;
      switch ((Yl(t), t.tag)) {
        case 2:
        case 16:
        case 15:
        case 0:
        case 11:
        case 7:
        case 8:
        case 12:
        case 9:
        case 14:
          return (Ae(t), null);
        case 1:
          return (Be(t.type) && Zo(), Ae(t), null);
        case 3:
          return (
            (r = t.stateNode),
            kr(),
            Y(Me),
            Y(Ce),
            ic(),
            r.pendingContext && ((r.context = r.pendingContext), (r.pendingContext = null)),
            (e === null || e.child === null) &&
              (xo(t)
                ? (t.flags |= 4)
                : e === null ||
                  (e.memoizedState.isDehydrated && !(t.flags & 256)) ||
                  ((t.flags |= 1024), it !== null && (Rl(it), (it = null)))),
            wl(e, t),
            Ae(t),
            null
          );
        case 5:
          rc(t);
          var i = Rn(Ii.current);
          if (((n = t.type), e !== null && t.stateNode != null))
            (xf(e, t, n, r, i), e.ref !== t.ref && ((t.flags |= 512), (t.flags |= 2097152)));
          else {
            if (!r) {
              if (t.stateNode === null) throw Error(P(166));
              return (Ae(t), null);
            }
            if (((e = Rn(Ct.current)), xo(t))) {
              ((r = t.stateNode), (n = t.type));
              var o = t.memoizedProps;
              switch (((r[At] = t), (r[Ti] = o), (e = (t.mode & 1) !== 0), n)) {
                case "dialog":
                  (K("cancel", r), K("close", r));
                  break;
                case "iframe":
                case "object":
                case "embed":
                  K("load", r);
                  break;
                case "video":
                case "audio":
                  for (i = 0; i < ai.length; i++) K(ai[i], r);
                  break;
                case "source":
                  K("error", r);
                  break;
                case "img":
                case "image":
                case "link":
                  (K("error", r), K("load", r));
                  break;
                case "details":
                  K("toggle", r);
                  break;
                case "input":
                  ($u(r, o), K("invalid", r));
                  break;
                case "select":
                  ((r._wrapperState = { wasMultiple: !!o.multiple }), K("invalid", r));
                  break;
                case "textarea":
                  (Ku(r, o), K("invalid", r));
              }
              (Js(n, o), (i = null));
              for (var s in o)
                if (o.hasOwnProperty(s)) {
                  var l = o[s];
                  s === "children"
                    ? typeof l == "string"
                      ? r.textContent !== l &&
                        (o.suppressHydrationWarning !== !0 && Io(r.textContent, l, e), (i = ["children", l]))
                      : typeof l == "number" &&
                        r.textContent !== "" + l &&
                        (o.suppressHydrationWarning !== !0 && Io(r.textContent, l, e), (i = ["children", "" + l]))
                    : mi.hasOwnProperty(s) && l != null && s === "onScroll" && K("scroll", r);
                }
              switch (n) {
                case "input":
                  (mo(r), Qu(r, o, !0));
                  break;
                case "textarea":
                  (mo(r), Yu(r));
                  break;
                case "select":
                case "option":
                  break;
                default:
                  typeof o.onClick == "function" && (r.onclick = Xo);
              }
              ((r = i), (t.updateQueue = r), r !== null && (t.flags |= 4));
            } else {
              ((s = i.nodeType === 9 ? i : i.ownerDocument),
                e === "http://www.w3.org/1999/xhtml" && (e = r0(n)),
                e === "http://www.w3.org/1999/xhtml"
                  ? n === "script"
                    ? ((e = s.createElement("div")),
                      (e.innerHTML = "<script><\/script>"),
                      (e = e.removeChild(e.firstChild)))
                    : typeof r.is == "string"
                      ? (e = s.createElement(n, { is: r.is }))
                      : ((e = s.createElement(n)),
                        n === "select" && ((s = e), r.multiple ? (s.multiple = !0) : r.size && (s.size = r.size)))
                  : (e = s.createElementNS(e, n)),
                (e[At] = t),
                (e[Ti] = r),
                If(e, t, !1, !1),
                (t.stateNode = e));
              e: {
                switch (((s = qs(n, r)), n)) {
                  case "dialog":
                    (K("cancel", e), K("close", e), (i = r));
                    break;
                  case "iframe":
                  case "object":
                  case "embed":
                    (K("load", e), (i = r));
                    break;
                  case "video":
                  case "audio":
                    for (i = 0; i < ai.length; i++) K(ai[i], e);
                    i = r;
                    break;
                  case "source":
                    (K("error", e), (i = r));
                    break;
                  case "img":
                  case "image":
                  case "link":
                    (K("error", e), K("load", e), (i = r));
                    break;
                  case "details":
                    (K("toggle", e), (i = r));
                    break;
                  case "input":
                    ($u(e, r), (i = Vs(e, r)), K("invalid", e));
                    break;
                  case "option":
                    i = r;
                    break;
                  case "select":
                    ((e._wrapperState = { wasMultiple: !!r.multiple }),
                      (i = ne({}, r, { value: void 0 })),
                      K("invalid", e));
                    break;
                  case "textarea":
                    (Ku(e, r), (i = Ks(e, r)), K("invalid", e));
                    break;
                  default:
                    i = r;
                }
                (Js(n, i), (l = i));
                for (o in l)
                  if (l.hasOwnProperty(o)) {
                    var c = l[o];
                    o === "style"
                      ? a0(e, c)
                      : o === "dangerouslySetInnerHTML"
                        ? ((c = c ? c.__html : void 0), c != null && i0(e, c))
                        : o === "children"
                          ? typeof c == "string"
                            ? (n !== "textarea" || c !== "") && yi(e, c)
                            : typeof c == "number" && yi(e, "" + c)
                          : o !== "suppressContentEditableWarning" &&
                            o !== "suppressHydrationWarning" &&
                            o !== "autoFocus" &&
                            (mi.hasOwnProperty(o)
                              ? c != null && o === "onScroll" && K("scroll", e)
                              : c != null && Nl(e, o, c, s));
                  }
                switch (n) {
                  case "input":
                    (mo(e), Qu(e, r, !1));
                    break;
                  case "textarea":
                    (mo(e), Yu(e));
                    break;
                  case "option":
                    r.value != null && e.setAttribute("value", "" + dn(r.value));
                    break;
                  case "select":
                    ((e.multiple = !!r.multiple),
                      (o = r.value),
                      o != null
                        ? gr(e, !!r.multiple, o, !1)
                        : r.defaultValue != null && gr(e, !!r.multiple, r.defaultValue, !0));
                    break;
                  default:
                    typeof i.onClick == "function" && (e.onclick = Xo);
                }
                switch (n) {
                  case "button":
                  case "input":
                  case "select":
                  case "textarea":
                    r = !!r.autoFocus;
                    break e;
                  case "img":
                    r = !0;
                    break e;
                  default:
                    r = !1;
                }
              }
              r && (t.flags |= 4);
            }
            t.ref !== null && ((t.flags |= 512), (t.flags |= 2097152));
          }
          return (Ae(t), null);
        case 6:
          if (e && t.stateNode != null) Lf(e, t, e.memoizedProps, r);
          else {
            if (typeof r != "string" && t.stateNode === null) throw Error(P(166));
            if (((n = Rn(Ii.current)), Rn(Ct.current), xo(t))) {
              if (
                ((r = t.stateNode),
                (n = t.memoizedProps),
                (r[At] = t),
                (o = r.nodeValue !== n) && ((e = Fe), e !== null))
              )
                switch (e.tag) {
                  case 3:
                    Io(r.nodeValue, n, (e.mode & 1) !== 0);
                    break;
                  case 5:
                    e.memoizedProps.suppressHydrationWarning !== !0 && Io(r.nodeValue, n, (e.mode & 1) !== 0);
                }
              o && (t.flags |= 4);
            } else ((r = (n.nodeType === 9 ? n : n.ownerDocument).createTextNode(r)), (r[At] = t), (t.stateNode = r));
          }
          return (Ae(t), null);
        case 13:
          if (
            (Y(ee),
            (r = t.memoizedState),
            e === null || (e.memoizedState !== null && e.memoizedState.dehydrated !== null))
          ) {
            if (q && Oe !== null && t.mode & 1 && !(t.flags & 128)) (Q0(), wr(), (t.flags |= 98560), (o = !1));
            else if (((o = xo(t)), r !== null && r.dehydrated !== null)) {
              if (e === null) {
                if (!o) throw Error(P(318));
                if (((o = t.memoizedState), (o = o !== null ? o.dehydrated : null), !o)) throw Error(P(317));
                o[At] = t;
              } else (wr(), !(t.flags & 128) && (t.memoizedState = null), (t.flags |= 4));
              (Ae(t), (o = !1));
            } else (it !== null && (Rl(it), (it = null)), (o = !0));
            if (!o) return t.flags & 65536 ? t : null;
          }
          return t.flags & 128
            ? ((t.lanes = n), t)
            : ((r = r !== null),
              r !== (e !== null && e.memoizedState !== null) &&
                r &&
                ((t.child.flags |= 8192), t.mode & 1 && (e === null || ee.current & 1 ? le === 0 && (le = 3) : mc())),
              t.updateQueue !== null && (t.flags |= 4),
              Ae(t),
              null);
        case 4:
          return (kr(), wl(e, t), e === null && Pi(t.stateNode.containerInfo), Ae(t), null);
        case 10:
          return (Zl(t.type._context), Ae(t), null);
        case 17:
          return (Be(t.type) && Zo(), Ae(t), null);
        case 19:
          if ((Y(ee), (o = t.memoizedState), o === null)) return (Ae(t), null);
          if (((r = (t.flags & 128) !== 0), (s = o.rendering), s === null))
            if (r) ei(o, !1);
            else {
              if (le !== 0 || (e !== null && e.flags & 128))
                for (e = t.child; e !== null;) {
                  if (((s = aa(e)), s !== null)) {
                    for (
                      t.flags |= 128,
                        ei(o, !1),
                        r = s.updateQueue,
                        r !== null && ((t.updateQueue = r), (t.flags |= 4)),
                        t.subtreeFlags = 0,
                        r = n,
                        n = t.child;
                      n !== null;
                    )
                      ((o = n),
                        (e = r),
                        (o.flags &= 14680066),
                        (s = o.alternate),
                        s === null
                          ? ((o.childLanes = 0),
                            (o.lanes = e),
                            (o.child = null),
                            (o.subtreeFlags = 0),
                            (o.memoizedProps = null),
                            (o.memoizedState = null),
                            (o.updateQueue = null),
                            (o.dependencies = null),
                            (o.stateNode = null))
                          : ((o.childLanes = s.childLanes),
                            (o.lanes = s.lanes),
                            (o.child = s.child),
                            (o.subtreeFlags = 0),
                            (o.deletions = null),
                            (o.memoizedProps = s.memoizedProps),
                            (o.memoizedState = s.memoizedState),
                            (o.updateQueue = s.updateQueue),
                            (o.type = s.type),
                            (e = s.dependencies),
                            (o.dependencies = e === null ? null : { lanes: e.lanes, firstContext: e.firstContext })),
                        (n = n.sibling));
                    return (Q(ee, (ee.current & 1) | 2), t.child);
                  }
                  e = e.sibling;
                }
              o.tail !== null && oe() > Er && ((t.flags |= 128), (r = !0), ei(o, !1), (t.lanes = 4194304));
            }
          else {
            if (!r)
              if (((e = aa(s)), e !== null)) {
                if (
                  ((t.flags |= 128),
                  (r = !0),
                  (n = e.updateQueue),
                  n !== null && ((t.updateQueue = n), (t.flags |= 4)),
                  ei(o, !0),
                  o.tail === null && o.tailMode === "hidden" && !s.alternate && !q)
                )
                  return (Ae(t), null);
              } else
                2 * oe() - o.renderingStartTime > Er &&
                  n !== 1073741824 &&
                  ((t.flags |= 128), (r = !0), ei(o, !1), (t.lanes = 4194304));
            o.isBackwards
              ? ((s.sibling = t.child), (t.child = s))
              : ((n = o.last), n !== null ? (n.sibling = s) : (t.child = s), (o.last = s));
          }
          return o.tail !== null
            ? ((t = o.tail),
              (o.rendering = t),
              (o.tail = t.sibling),
              (o.renderingStartTime = oe()),
              (t.sibling = null),
              (n = ee.current),
              Q(ee, r ? (n & 1) | 2 : n & 1),
              t)
            : (Ae(t), null);
        case 22:
        case 23:
          return (
            gc(),
            (r = t.memoizedState !== null),
            e !== null && (e.memoizedState !== null) !== r && (t.flags |= 8192),
            r && t.mode & 1 ? We & 1073741824 && (Ae(t), t.subtreeFlags & 6 && (t.flags |= 8192)) : Ae(t),
            null
          );
        case 24:
          return null;
        case 25:
          return null;
      }
      throw Error(P(156, t.tag));
    }
    function zg(e, t) {
      switch ((Yl(t), t.tag)) {
        case 1:
          return (Be(t.type) && Zo(), (e = t.flags), e & 65536 ? ((t.flags = (e & -65537) | 128), t) : null);
        case 3:
          return (
            kr(),
            Y(Me),
            Y(Ce),
            ic(),
            (e = t.flags),
            e & 65536 && !(e & 128) ? ((t.flags = (e & -65537) | 128), t) : null
          );
        case 5:
          return (rc(t), null);
        case 13:
          if ((Y(ee), (e = t.memoizedState), e !== null && e.dehydrated !== null)) {
            if (t.alternate === null) throw Error(P(340));
            wr();
          }
          return ((e = t.flags), e & 65536 ? ((t.flags = (e & -65537) | 128), t) : null);
        case 19:
          return (Y(ee), null);
        case 4:
          return (kr(), null);
        case 10:
          return (Zl(t.type._context), null);
        case 22:
        case 23:
          return (gc(), null);
        case 24:
          return null;
        default:
          return null;
      }
    }
    var Mo = !1,
      be = !1,
      Gg = typeof WeakSet == "function" ? WeakSet : Set,
      x = null;
    function pr(e, t) {
      var n = e.ref;
      if (n !== null)
        if (typeof n == "function")
          try {
            n(null);
          } catch (r) {
            ie(e, t, r);
          }
        else n.current = null;
    }
    function Pl(e, t, n) {
      try {
        n();
      } catch (r) {
        ie(e, t, r);
      }
    }
    var Hd = !1;
    function Ug(e, t) {
      if (((sl = Yo), (e = N0()), Ql(e))) {
        if ("selectionStart" in e) var n = { start: e.selectionStart, end: e.selectionEnd };
        else
          e: {
            n = ((n = e.ownerDocument) && n.defaultView) || window;
            var r = n.getSelection && n.getSelection();
            if (r && r.rangeCount !== 0) {
              n = r.anchorNode;
              var i = r.anchorOffset,
                o = r.focusNode;
              r = r.focusOffset;
              try {
                (n.nodeType, o.nodeType);
              } catch {
                n = null;
                break e;
              }
              var s = 0,
                l = -1,
                c = -1,
                h = 0,
                v = 0,
                A = e,
                y = null;
              t: for (;;) {
                for (
                  var E;
                  A !== n || (i !== 0 && A.nodeType !== 3) || (l = s + i),
                    A !== o || (r !== 0 && A.nodeType !== 3) || (c = s + r),
                    A.nodeType === 3 && (s += A.nodeValue.length),
                    (E = A.firstChild) !== null;
                )
                  ((y = A), (A = E));
                for (;;) {
                  if (A === e) break t;
                  if ((y === n && ++h === i && (l = s), y === o && ++v === r && (c = s), (E = A.nextSibling) !== null))
                    break;
                  ((A = y), (y = A.parentNode));
                }
                A = E;
              }
              n = l === -1 || c === -1 ? null : { start: l, end: c };
            } else n = null;
          }
        n = n || { start: 0, end: 0 };
      } else n = null;
      for (ll = { focusedElem: e, selectionRange: n }, Yo = !1, x = t; x !== null;)
        if (((t = x), (e = t.child), (t.subtreeFlags & 1028) !== 0 && e !== null)) ((e.return = t), (x = e));
        else
          for (; x !== null;) {
            t = x;
            try {
              var b = t.alternate;
              if (t.flags & 1024)
                switch (t.tag) {
                  case 0:
                  case 11:
                  case 15:
                    break;
                  case 1:
                    if (b !== null) {
                      var k = b.memoizedProps,
                        L = b.memoizedState,
                        f = t.stateNode,
                        u = f.getSnapshotBeforeUpdate(t.elementType === t.type ? k : nt(t.type, k), L);
                      f.__reactInternalSnapshotBeforeUpdate = u;
                    }
                    break;
                  case 3:
                    var p = t.stateNode.containerInfo;
                    p.nodeType === 1
                      ? (p.textContent = "")
                      : p.nodeType === 9 && p.documentElement && p.removeChild(p.documentElement);
                    break;
                  case 5:
                  case 6:
                  case 4:
                  case 17:
                    break;
                  default:
                    throw Error(P(163));
                }
            } catch (C) {
              ie(t, t.return, C);
            }
            if (((e = t.sibling), e !== null)) {
              ((e.return = t.return), (x = e));
              break;
            }
            x = t.return;
          }
      return ((b = Hd), (Hd = !1), b);
    }
    function pi(e, t, n) {
      var r = t.updateQueue;
      if (((r = r !== null ? r.lastEffect : null), r !== null)) {
        var i = (r = r.next);
        do {
          if ((i.tag & e) === e) {
            var o = i.destroy;
            ((i.destroy = void 0), o !== void 0 && Pl(t, n, o));
          }
          i = i.next;
        } while (i !== r);
      }
    }
    function Sa(e, t) {
      if (((t = t.updateQueue), (t = t !== null ? t.lastEffect : null), t !== null)) {
        var n = (t = t.next);
        do {
          if ((n.tag & e) === e) {
            var r = n.create;
            n.destroy = r();
          }
          n = n.next;
        } while (n !== t);
      }
    }
    function kl(e) {
      var t = e.ref;
      if (t !== null) {
        var n = e.stateNode;
        switch (e.tag) {
          case 5:
            e = n;
            break;
          default:
            e = n;
        }
        typeof t == "function" ? t(e) : (t.current = e);
      }
    }
    function Rf(e) {
      var t = e.alternate;
      (t !== null && ((e.alternate = null), Rf(t)),
        (e.child = null),
        (e.deletions = null),
        (e.sibling = null),
        e.tag === 5 &&
          ((t = e.stateNode), t !== null && (delete t[At], delete t[Ti], delete t[dl], delete t[kg], delete t[Tg])),
        (e.stateNode = null),
        (e.return = null),
        (e.dependencies = null),
        (e.memoizedProps = null),
        (e.memoizedState = null),
        (e.pendingProps = null),
        (e.stateNode = null),
        (e.updateQueue = null));
    }
    function Mf(e) {
      return e.tag === 5 || e.tag === 3 || e.tag === 4;
    }
    function _d(e) {
      e: for (;;) {
        for (; e.sibling === null;) {
          if (e.return === null || Mf(e.return)) return null;
          e = e.return;
        }
        for (e.sibling.return = e.return, e = e.sibling; e.tag !== 5 && e.tag !== 6 && e.tag !== 18;) {
          if (e.flags & 2 || e.child === null || e.tag === 4) continue e;
          ((e.child.return = e), (e = e.child));
        }
        if (!(e.flags & 2)) return e.stateNode;
      }
    }
    function Tl(e, t, n) {
      var r = e.tag;
      if (r === 5 || r === 6)
        ((e = e.stateNode),
          t
            ? n.nodeType === 8
              ? n.parentNode.insertBefore(e, t)
              : n.insertBefore(e, t)
            : (n.nodeType === 8 ? ((t = n.parentNode), t.insertBefore(e, n)) : ((t = n), t.appendChild(e)),
              (n = n._reactRootContainer),
              n != null || t.onclick !== null || (t.onclick = Xo)));
      else if (r !== 4 && ((e = e.child), e !== null))
        for (Tl(e, t, n), e = e.sibling; e !== null;) (Tl(e, t, n), (e = e.sibling));
    }
    function El(e, t, n) {
      var r = e.tag;
      if (r === 5 || r === 6) ((e = e.stateNode), t ? n.insertBefore(e, t) : n.appendChild(e));
      else if (r !== 4 && ((e = e.child), e !== null))
        for (El(e, t, n), e = e.sibling; e !== null;) (El(e, t, n), (e = e.sibling));
    }
    var fe = null,
      rt = !1;
    function Yt(e, t, n) {
      for (n = n.child; n !== null;) (Bf(e, t, n), (n = n.sibling));
    }
    function Bf(e, t, n) {
      if (bt && typeof bt.onCommitFiberUnmount == "function")
        try {
          bt.onCommitFiberUnmount(ha, n);
        } catch {}
      switch (n.tag) {
        case 5:
          be || pr(n, t);
        case 6:
          var r = fe,
            i = rt;
          ((fe = null),
            Yt(e, t, n),
            (fe = r),
            (rt = i),
            fe !== null &&
              (rt
                ? ((e = fe), (n = n.stateNode), e.nodeType === 8 ? e.parentNode.removeChild(n) : e.removeChild(n))
                : fe.removeChild(n.stateNode)));
          break;
        case 18:
          fe !== null &&
            (rt
              ? ((e = fe),
                (n = n.stateNode),
                e.nodeType === 8 ? Ls(e.parentNode, n) : e.nodeType === 1 && Ls(e, n),
                Ci(e))
              : Ls(fe, n.stateNode));
          break;
        case 4:
          ((r = fe), (i = rt), (fe = n.stateNode.containerInfo), (rt = !0), Yt(e, t, n), (fe = r), (rt = i));
          break;
        case 0:
        case 11:
        case 14:
        case 15:
          if (!be && ((r = n.updateQueue), r !== null && ((r = r.lastEffect), r !== null))) {
            i = r = r.next;
            do {
              var o = i,
                s = o.destroy;
              ((o = o.tag), s !== void 0 && (o & 2 || o & 4) && Pl(n, t, s), (i = i.next));
            } while (i !== r);
          }
          Yt(e, t, n);
          break;
        case 1:
          if (!be && (pr(n, t), (r = n.stateNode), typeof r.componentWillUnmount == "function"))
            try {
              ((r.props = n.memoizedProps), (r.state = n.memoizedState), r.componentWillUnmount());
            } catch (l) {
              ie(n, t, l);
            }
          Yt(e, t, n);
          break;
        case 21:
          Yt(e, t, n);
          break;
        case 22:
          n.mode & 1 ? ((be = (r = be) || n.memoizedState !== null), Yt(e, t, n), (be = r)) : Yt(e, t, n);
          break;
        default:
          Yt(e, t, n);
      }
    }
    function zd(e) {
      var t = e.updateQueue;
      if (t !== null) {
        e.updateQueue = null;
        var n = e.stateNode;
        (n === null && (n = e.stateNode = new Gg()),
          t.forEach(function (r) {
            var i = Xg.bind(null, e, r);
            n.has(r) || (n.add(r), r.then(i, i));
          }));
      }
    }
    function tt(e, t) {
      var n = t.deletions;
      if (n !== null)
        for (var r = 0; r < n.length; r++) {
          var i = n[r];
          try {
            var o = e,
              s = t,
              l = s;
            e: for (; l !== null;) {
              switch (l.tag) {
                case 5:
                  ((fe = l.stateNode), (rt = !1));
                  break e;
                case 3:
                  ((fe = l.stateNode.containerInfo), (rt = !0));
                  break e;
                case 4:
                  ((fe = l.stateNode.containerInfo), (rt = !0));
                  break e;
              }
              l = l.return;
            }
            if (fe === null) throw Error(P(160));
            (Bf(o, s, i), (fe = null), (rt = !1));
            var c = i.alternate;
            (c !== null && (c.return = null), (i.return = null));
          } catch (h) {
            ie(i, t, h);
          }
        }
      if (t.subtreeFlags & 12854) for (t = t.child; t !== null;) (Nf(t, e), (t = t.sibling));
    }
    function Nf(e, t) {
      var n = e.alternate,
        r = e.flags;
      switch (e.tag) {
        case 0:
        case 11:
        case 14:
        case 15:
          if ((tt(t, e), yt(e), r & 4)) {
            try {
              (pi(3, e, e.return), Sa(3, e));
            } catch (k) {
              ie(e, e.return, k);
            }
            try {
              pi(5, e, e.return);
            } catch (k) {
              ie(e, e.return, k);
            }
          }
          break;
        case 1:
          (tt(t, e), yt(e), r & 512 && n !== null && pr(n, n.return));
          break;
        case 5:
          if ((tt(t, e), yt(e), r & 512 && n !== null && pr(n, n.return), e.flags & 32)) {
            var i = e.stateNode;
            try {
              yi(i, "");
            } catch (k) {
              ie(e, e.return, k);
            }
          }
          if (r & 4 && ((i = e.stateNode), i != null)) {
            var o = e.memoizedProps,
              s = n !== null ? n.memoizedProps : o,
              l = e.type,
              c = e.updateQueue;
            if (((e.updateQueue = null), c !== null))
              try {
                (l === "input" && o.type === "radio" && o.name != null && t0(i, o), qs(l, s));
                var h = qs(l, o);
                for (s = 0; s < c.length; s += 2) {
                  var v = c[s],
                    A = c[s + 1];
                  v === "style"
                    ? a0(i, A)
                    : v === "dangerouslySetInnerHTML"
                      ? i0(i, A)
                      : v === "children"
                        ? yi(i, A)
                        : Nl(i, v, A, h);
                }
                switch (l) {
                  case "input":
                    $s(i, o);
                    break;
                  case "textarea":
                    n0(i, o);
                    break;
                  case "select":
                    var y = i._wrapperState.wasMultiple;
                    i._wrapperState.wasMultiple = !!o.multiple;
                    var E = o.value;
                    E != null
                      ? gr(i, !!o.multiple, E, !1)
                      : y !== !!o.multiple &&
                        (o.defaultValue != null
                          ? gr(i, !!o.multiple, o.defaultValue, !0)
                          : gr(i, !!o.multiple, o.multiple ? [] : "", !1));
                }
                i[Ti] = o;
              } catch (k) {
                ie(e, e.return, k);
              }
          }
          break;
        case 6:
          if ((tt(t, e), yt(e), r & 4)) {
            if (e.stateNode === null) throw Error(P(162));
            ((i = e.stateNode), (o = e.memoizedProps));
            try {
              i.nodeValue = o;
            } catch (k) {
              ie(e, e.return, k);
            }
          }
          break;
        case 3:
          if ((tt(t, e), yt(e), r & 4 && n !== null && n.memoizedState.isDehydrated))
            try {
              Ci(t.containerInfo);
            } catch (k) {
              ie(e, e.return, k);
            }
          break;
        case 4:
          (tt(t, e), yt(e));
          break;
        case 13:
          (tt(t, e),
            yt(e),
            (i = e.child),
            i.flags & 8192 &&
              ((o = i.memoizedState !== null),
              (i.stateNode.isHidden = o),
              !o || (i.alternate !== null && i.alternate.memoizedState !== null) || (pc = oe())),
            r & 4 && zd(e));
          break;
        case 22:
          if (
            ((v = n !== null && n.memoizedState !== null),
            e.mode & 1 ? ((be = (h = be) || v), tt(t, e), (be = h)) : tt(t, e),
            yt(e),
            r & 8192)
          ) {
            if (((h = e.memoizedState !== null), (e.stateNode.isHidden = h) && !v && e.mode & 1))
              for (x = e, v = e.child; v !== null;) {
                for (A = x = v; x !== null;) {
                  switch (((y = x), (E = y.child), y.tag)) {
                    case 0:
                    case 11:
                    case 14:
                    case 15:
                      pi(4, y, y.return);
                      break;
                    case 1:
                      pr(y, y.return);
                      var b = y.stateNode;
                      if (typeof b.componentWillUnmount == "function") {
                        ((r = y), (n = y.return));
                        try {
                          ((t = r), (b.props = t.memoizedProps), (b.state = t.memoizedState), b.componentWillUnmount());
                        } catch (k) {
                          ie(r, n, k);
                        }
                      }
                      break;
                    case 5:
                      pr(y, y.return);
                      break;
                    case 22:
                      if (y.memoizedState !== null) {
                        Ud(A);
                        continue;
                      }
                  }
                  E !== null ? ((E.return = y), (x = E)) : Ud(A);
                }
                v = v.sibling;
              }
            e: for (v = null, A = e; ;) {
              if (A.tag === 5) {
                if (v === null) {
                  v = A;
                  try {
                    ((i = A.stateNode),
                      h
                        ? ((o = i.style),
                          typeof o.setProperty == "function"
                            ? o.setProperty("display", "none", "important")
                            : (o.display = "none"))
                        : ((l = A.stateNode),
                          (c = A.memoizedProps.style),
                          (s = c != null && c.hasOwnProperty("display") ? c.display : null),
                          (l.style.display = o0("display", s))));
                  } catch (k) {
                    ie(e, e.return, k);
                  }
                }
              } else if (A.tag === 6) {
                if (v === null)
                  try {
                    A.stateNode.nodeValue = h ? "" : A.memoizedProps;
                  } catch (k) {
                    ie(e, e.return, k);
                  }
              } else if (((A.tag !== 22 && A.tag !== 23) || A.memoizedState === null || A === e) && A.child !== null) {
                ((A.child.return = A), (A = A.child));
                continue;
              }
              if (A === e) break e;
              for (; A.sibling === null;) {
                if (A.return === null || A.return === e) break e;
                (v === A && (v = null), (A = A.return));
              }
              (v === A && (v = null), (A.sibling.return = A.return), (A = A.sibling));
            }
          }
          break;
        case 19:
          (tt(t, e), yt(e), r & 4 && zd(e));
          break;
        case 21:
          break;
        default:
          (tt(t, e), yt(e));
      }
    }
    function yt(e) {
      var t = e.flags;
      if (t & 2) {
        try {
          e: {
            for (var n = e.return; n !== null;) {
              if (Mf(n)) {
                var r = n;
                break e;
              }
              n = n.return;
            }
            throw Error(P(160));
          }
          switch (r.tag) {
            case 5:
              var i = r.stateNode;
              r.flags & 32 && (yi(i, ""), (r.flags &= -33));
              var o = _d(e);
              El(e, o, i);
              break;
            case 3:
            case 4:
              var s = r.stateNode.containerInfo,
                l = _d(e);
              Tl(e, l, s);
              break;
            default:
              throw Error(P(161));
          }
        } catch (c) {
          ie(e, e.return, c);
        }
        e.flags &= -3;
      }
      t & 4096 && (e.flags &= -4097);
    }
    function jg(e, t, n) {
      ((x = e), Df(e, t, n));
    }
    function Df(e, t, n) {
      for (var r = (e.mode & 1) !== 0; x !== null;) {
        var i = x,
          o = i.child;
        if (i.tag === 22 && r) {
          var s = i.memoizedState !== null || Mo;
          if (!s) {
            var l = i.alternate,
              c = (l !== null && l.memoizedState !== null) || be;
            l = Mo;
            var h = be;
            if (((Mo = s), (be = c) && !h))
              for (x = i; x !== null;)
                ((s = x),
                  (c = s.child),
                  s.tag === 22 && s.memoizedState !== null ? jd(i) : c !== null ? ((c.return = s), (x = c)) : jd(i));
            for (; o !== null;) ((x = o), Df(o, t, n), (o = o.sibling));
            ((x = i), (Mo = l), (be = h));
          }
          Gd(e, t, n);
        } else i.subtreeFlags & 8772 && o !== null ? ((o.return = i), (x = o)) : Gd(e, t, n);
      }
    }
    function Gd(e) {
      for (; x !== null;) {
        var t = x;
        if (t.flags & 8772) {
          var n = t.alternate;
          try {
            if (t.flags & 8772)
              switch (t.tag) {
                case 0:
                case 11:
                case 15:
                  be || Sa(5, t);
                  break;
                case 1:
                  var r = t.stateNode;
                  if (t.flags & 4 && !be)
                    if (n === null) r.componentDidMount();
                    else {
                      var i = t.elementType === t.type ? n.memoizedProps : nt(t.type, n.memoizedProps);
                      r.componentDidUpdate(i, n.memoizedState, r.__reactInternalSnapshotBeforeUpdate);
                    }
                  var o = t.updateQueue;
                  o !== null && Td(t, o, r);
                  break;
                case 3:
                  var s = t.updateQueue;
                  if (s !== null) {
                    if (((n = null), t.child !== null))
                      switch (t.child.tag) {
                        case 5:
                          n = t.child.stateNode;
                          break;
                        case 1:
                          n = t.child.stateNode;
                      }
                    Td(t, s, n);
                  }
                  break;
                case 5:
                  var l = t.stateNode;
                  if (n === null && t.flags & 4) {
                    n = l;
                    var c = t.memoizedProps;
                    switch (t.type) {
                      case "button":
                      case "input":
                      case "select":
                      case "textarea":
                        c.autoFocus && n.focus();
                        break;
                      case "img":
                        c.src && (n.src = c.src);
                    }
                  }
                  break;
                case 6:
                  break;
                case 4:
                  break;
                case 12:
                  break;
                case 13:
                  if (t.memoizedState === null) {
                    var h = t.alternate;
                    if (h !== null) {
                      var v = h.memoizedState;
                      if (v !== null) {
                        var A = v.dehydrated;
                        A !== null && Ci(A);
                      }
                    }
                  }
                  break;
                case 19:
                case 17:
                case 21:
                case 22:
                case 23:
                case 25:
                  break;
                default:
                  throw Error(P(163));
              }
            be || (t.flags & 512 && kl(t));
          } catch (y) {
            ie(t, t.return, y);
          }
        }
        if (t === e) {
          x = null;
          break;
        }
        if (((n = t.sibling), n !== null)) {
          ((n.return = t.return), (x = n));
          break;
        }
        x = t.return;
      }
    }
    function Ud(e) {
      for (; x !== null;) {
        var t = x;
        if (t === e) {
          x = null;
          break;
        }
        var n = t.sibling;
        if (n !== null) {
          ((n.return = t.return), (x = n));
          break;
        }
        x = t.return;
      }
    }
    function jd(e) {
      for (; x !== null;) {
        var t = x;
        try {
          switch (t.tag) {
            case 0:
            case 11:
            case 15:
              var n = t.return;
              try {
                Sa(4, t);
              } catch (c) {
                ie(t, n, c);
              }
              break;
            case 1:
              var r = t.stateNode;
              if (typeof r.componentDidMount == "function") {
                var i = t.return;
                try {
                  r.componentDidMount();
                } catch (c) {
                  ie(t, i, c);
                }
              }
              var o = t.return;
              try {
                kl(t);
              } catch (c) {
                ie(t, o, c);
              }
              break;
            case 5:
              var s = t.return;
              try {
                kl(t);
              } catch (c) {
                ie(t, s, c);
              }
          }
        } catch (c) {
          ie(t, t.return, c);
        }
        if (t === e) {
          x = null;
          break;
        }
        var l = t.sibling;
        if (l !== null) {
          ((l.return = t.return), (x = l));
          break;
        }
        x = t.return;
      }
    }
    var Vg = Math.ceil,
      ca = Dt.ReactCurrentDispatcher,
      dc = Dt.ReactCurrentOwner,
      Qe = Dt.ReactCurrentBatchConfig,
      _ = 0,
      ue = null,
      ae = null,
      pe = 0,
      We = 0,
      hr = hn(0),
      le = 0,
      Mi = null,
      On = 0,
      wa = 0,
      fc = 0,
      hi = null,
      Le = null,
      pc = 0,
      Er = 1 / 0,
      Tt = null,
      ua = !1,
      Il = null,
      ln = null,
      Bo = !1,
      tn = null,
      da = 0,
      gi = 0,
      xl = null,
      zo = -1,
      Go = 0;
    function Pe() {
      return _ & 6 ? oe() : zo !== -1 ? zo : (zo = oe());
    }
    function cn(e) {
      return e.mode & 1
        ? _ & 2 && pe !== 0
          ? pe & -pe
          : Ig.transition !== null
            ? (Go === 0 && (Go = v0()), Go)
            : ((e = G), e !== 0 || ((e = window.event), (e = e === void 0 ? 16 : k0(e.type))), e)
        : 1;
    }
    function at(e, t, n, r) {
      if (50 < gi) throw ((gi = 0), (xl = null), Error(P(185)));
      (Bi(e, n, r),
        (!(_ & 2) || e !== ue) &&
          (e === ue && (!(_ & 2) && (wa |= n), le === 4 && Zt(e, pe)),
          Ne(e, r),
          n === 1 && _ === 0 && !(t.mode & 1) && ((Er = oe() + 500), Aa && gn())));
    }
    function Ne(e, t) {
      var n = e.callbackNode;
      Lh(e, t);
      var r = Ko(e, e === ue ? pe : 0);
      if (r === 0) (n !== null && Xu(n), (e.callbackNode = null), (e.callbackPriority = 0));
      else if (((t = r & -r), e.callbackPriority !== t)) {
        if ((n != null && Xu(n), t === 1))
          (e.tag === 0 ? Eg(Vd.bind(null, e)) : j0(Vd.bind(null, e)),
            wg(function () {
              !(_ & 6) && gn();
            }),
            (n = null));
        else {
          switch (A0(r)) {
            case 1:
              n = Hl;
              break;
            case 4:
              n = m0;
              break;
            case 16:
              n = Qo;
              break;
            case 536870912:
              n = y0;
              break;
            default:
              n = Qo;
          }
          n = Uf(n, Wf.bind(null, e));
        }
        ((e.callbackPriority = t), (e.callbackNode = n));
      }
    }
    function Wf(e, t) {
      if (((zo = -1), (Go = 0), _ & 6)) throw Error(P(327));
      var n = e.callbackNode;
      if (br() && e.callbackNode !== n) return null;
      var r = Ko(e, e === ue ? pe : 0);
      if (r === 0) return null;
      if (r & 30 || r & e.expiredLanes || t) t = fa(e, r);
      else {
        t = r;
        var i = _;
        _ |= 2;
        var o = Ff();
        (ue !== e || pe !== t) && ((Tt = null), (Er = oe() + 500), Mn(e, t));
        do
          try {
            Kg();
            break;
          } catch (l) {
            Of(e, l);
          }
        while (!0);
        (Xl(), (ca.current = o), (_ = i), ae !== null ? (t = 0) : ((ue = null), (pe = 0), (t = le)));
      }
      if (t !== 0) {
        if ((t === 2 && ((i = nl(e)), i !== 0 && ((r = i), (t = Ll(e, i)))), t === 1))
          throw ((n = Mi), Mn(e, 0), Zt(e, r), Ne(e, oe()), n);
        if (t === 6) Zt(e, r);
        else {
          if (
            ((i = e.current.alternate),
            !(r & 30) &&
              !$g(i) &&
              ((t = fa(e, r)), t === 2 && ((o = nl(e)), o !== 0 && ((r = o), (t = Ll(e, o)))), t === 1))
          )
            throw ((n = Mi), Mn(e, 0), Zt(e, r), Ne(e, oe()), n);
          switch (((e.finishedWork = i), (e.finishedLanes = r), t)) {
            case 0:
            case 1:
              throw Error(P(345));
            case 2:
              In(e, Le, Tt);
              break;
            case 3:
              if ((Zt(e, r), (r & 130023424) === r && ((t = pc + 500 - oe()), 10 < t))) {
                if (Ko(e, 0) !== 0) break;
                if (((i = e.suspendedLanes), (i & r) !== r)) {
                  (Pe(), (e.pingedLanes |= e.suspendedLanes & i));
                  break;
                }
                e.timeoutHandle = ul(In.bind(null, e, Le, Tt), t);
                break;
              }
              In(e, Le, Tt);
              break;
            case 4:
              if ((Zt(e, r), (r & 4194240) === r)) break;
              for (t = e.eventTimes, i = -1; 0 < r;) {
                var s = 31 - ot(r);
                ((o = 1 << s), (s = t[s]), s > i && (i = s), (r &= ~o));
              }
              if (
                ((r = i),
                (r = oe() - r),
                (r =
                  (120 > r
                    ? 120
                    : 480 > r
                      ? 480
                      : 1080 > r
                        ? 1080
                        : 1920 > r
                          ? 1920
                          : 3e3 > r
                            ? 3e3
                            : 4320 > r
                              ? 4320
                              : 1960 * Vg(r / 1960)) - r),
                10 < r)
              ) {
                e.timeoutHandle = ul(In.bind(null, e, Le, Tt), r);
                break;
              }
              In(e, Le, Tt);
              break;
            case 5:
              In(e, Le, Tt);
              break;
            default:
              throw Error(P(329));
          }
        }
      }
      return (Ne(e, oe()), e.callbackNode === n ? Wf.bind(null, e) : null);
    }
    function Ll(e, t) {
      var n = hi;
      return (
        e.current.memoizedState.isDehydrated && (Mn(e, t).flags |= 256),
        (e = fa(e, t)),
        e !== 2 && ((t = Le), (Le = n), t !== null && Rl(t)),
        e
      );
    }
    function Rl(e) {
      Le === null ? (Le = e) : Le.push.apply(Le, e);
    }
    function $g(e) {
      for (var t = e; ;) {
        if (t.flags & 16384) {
          var n = t.updateQueue;
          if (n !== null && ((n = n.stores), n !== null))
            for (var r = 0; r < n.length; r++) {
              var i = n[r],
                o = i.getSnapshot;
              i = i.value;
              try {
                if (!st(o(), i)) return !1;
              } catch {
                return !1;
              }
            }
        }
        if (((n = t.child), t.subtreeFlags & 16384 && n !== null)) ((n.return = t), (t = n));
        else {
          if (t === e) break;
          for (; t.sibling === null;) {
            if (t.return === null || t.return === e) return !0;
            t = t.return;
          }
          ((t.sibling.return = t.return), (t = t.sibling));
        }
      }
      return !0;
    }
    function Zt(e, t) {
      for (t &= ~fc, t &= ~wa, e.suspendedLanes |= t, e.pingedLanes &= ~t, e = e.expirationTimes; 0 < t;) {
        var n = 31 - ot(t),
          r = 1 << n;
        ((e[n] = -1), (t &= ~r));
      }
    }
    function Vd(e) {
      if (_ & 6) throw Error(P(327));
      br();
      var t = Ko(e, 0);
      if (!(t & 1)) return (Ne(e, oe()), null);
      var n = fa(e, t);
      if (e.tag !== 0 && n === 2) {
        var r = nl(e);
        r !== 0 && ((t = r), (n = Ll(e, r)));
      }
      if (n === 1) throw ((n = Mi), Mn(e, 0), Zt(e, t), Ne(e, oe()), n);
      if (n === 6) throw Error(P(345));
      return ((e.finishedWork = e.current.alternate), (e.finishedLanes = t), In(e, Le, Tt), Ne(e, oe()), null);
    }
    function hc(e, t) {
      var n = _;
      _ |= 1;
      try {
        return e(t);
      } finally {
        ((_ = n), _ === 0 && ((Er = oe() + 500), Aa && gn()));
      }
    }
    function Fn(e) {
      tn !== null && tn.tag === 0 && !(_ & 6) && br();
      var t = _;
      _ |= 1;
      var n = Qe.transition,
        r = G;
      try {
        if (((Qe.transition = null), (G = 1), e)) return e();
      } finally {
        ((G = r), (Qe.transition = n), (_ = t), !(_ & 6) && gn());
      }
    }
    function gc() {
      ((We = hr.current), Y(hr));
    }
    function Mn(e, t) {
      ((e.finishedWork = null), (e.finishedLanes = 0));
      var n = e.timeoutHandle;
      if ((n !== -1 && ((e.timeoutHandle = -1), Sg(n)), ae !== null))
        for (n = ae.return; n !== null;) {
          var r = n;
          switch ((Yl(r), r.tag)) {
            case 1:
              ((r = r.type.childContextTypes), r != null && Zo());
              break;
            case 3:
              (kr(), Y(Me), Y(Ce), ic());
              break;
            case 5:
              rc(r);
              break;
            case 4:
              kr();
              break;
            case 13:
              Y(ee);
              break;
            case 19:
              Y(ee);
              break;
            case 10:
              Zl(r.type._context);
              break;
            case 22:
            case 23:
              gc();
          }
          n = n.return;
        }
      if (
        ((ue = e),
        (ae = e = un(e.current, null)),
        (pe = We = t),
        (le = 0),
        (Mi = null),
        (fc = wa = On = 0),
        (Le = hi = null),
        Ln !== null)
      ) {
        for (t = 0; t < Ln.length; t++)
          if (((n = Ln[t]), (r = n.interleaved), r !== null)) {
            n.interleaved = null;
            var i = r.next,
              o = n.pending;
            if (o !== null) {
              var s = o.next;
              ((o.next = i), (r.next = s));
            }
            n.pending = r;
          }
        Ln = null;
      }
      return e;
    }
    function Of(e, t) {
      do {
        var n = ae;
        try {
          if ((Xl(), (Fo.current = la), sa)) {
            for (var r = te.memoizedState; r !== null;) {
              var i = r.queue;
              (i !== null && (i.pending = null), (r = r.next));
            }
            sa = !1;
          }
          if (
            ((Wn = 0), (ce = se = te = null), (fi = !1), (xi = 0), (dc.current = null), n === null || n.return === null)
          ) {
            ((le = 1), (Mi = t), (ae = null));
            break;
          }
          e: {
            var o = e,
              s = n.return,
              l = n,
              c = t;
            if (((t = pe), (l.flags |= 32768), c !== null && typeof c == "object" && typeof c.then == "function")) {
              var h = c,
                v = l,
                A = v.tag;
              if (!(v.mode & 1) && (A === 0 || A === 11 || A === 15)) {
                var y = v.alternate;
                y
                  ? ((v.updateQueue = y.updateQueue), (v.memoizedState = y.memoizedState), (v.lanes = y.lanes))
                  : ((v.updateQueue = null), (v.memoizedState = null));
              }
              var E = Md(s);
              if (E !== null) {
                ((E.flags &= -257), Bd(E, s, l, o, t), E.mode & 1 && Rd(o, h, t), (t = E), (c = h));
                var b = t.updateQueue;
                if (b === null) {
                  var k = new Set();
                  (k.add(c), (t.updateQueue = k));
                } else b.add(c);
                break e;
              } else {
                if (!(t & 1)) {
                  (Rd(o, h, t), mc());
                  break e;
                }
                c = Error(P(426));
              }
            } else if (q && l.mode & 1) {
              var L = Md(s);
              if (L !== null) {
                (!(L.flags & 65536) && (L.flags |= 256), Bd(L, s, l, o, t), Jl(Tr(c, l)));
                break e;
              }
            }
            ((o = c = Tr(c, l)), le !== 4 && (le = 2), hi === null ? (hi = [o]) : hi.push(o), (o = s));
            do {
              switch (o.tag) {
                case 3:
                  ((o.flags |= 65536), (t &= -t), (o.lanes |= t));
                  var f = bf(o, c, t);
                  kd(o, f);
                  break e;
                case 1:
                  l = c;
                  var u = o.type,
                    p = o.stateNode;
                  if (
                    !(o.flags & 128) &&
                    (typeof u.getDerivedStateFromError == "function" ||
                      (p !== null && typeof p.componentDidCatch == "function" && (ln === null || !ln.has(p))))
                  ) {
                    ((o.flags |= 65536), (t &= -t), (o.lanes |= t));
                    var C = Cf(o, l, t);
                    kd(o, C);
                    break e;
                  }
              }
              o = o.return;
            } while (o !== null);
          }
          _f(n);
        } catch (I) {
          ((t = I), ae === n && n !== null && (ae = n = n.return));
          continue;
        }
        break;
      } while (!0);
    }
    function Ff() {
      var e = ca.current;
      return ((ca.current = la), e === null ? la : e);
    }
    function mc() {
      ((le === 0 || le === 3 || le === 2) && (le = 4),
        ue === null || (!(On & 268435455) && !(wa & 268435455)) || Zt(ue, pe));
    }
    function fa(e, t) {
      var n = _;
      _ |= 2;
      var r = Ff();
      (ue !== e || pe !== t) && ((Tt = null), Mn(e, t));
      do
        try {
          Qg();
          break;
        } catch (i) {
          Of(e, i);
        }
      while (!0);
      if ((Xl(), (_ = n), (ca.current = r), ae !== null)) throw Error(P(261));
      return ((ue = null), (pe = 0), le);
    }
    function Qg() {
      for (; ae !== null;) Hf(ae);
    }
    function Kg() {
      for (; ae !== null && !Ch();) Hf(ae);
    }
    function Hf(e) {
      var t = Gf(e.alternate, e, We);
      ((e.memoizedProps = e.pendingProps), t === null ? _f(e) : (ae = t), (dc.current = null));
    }
    function _f(e) {
      var t = e;
      do {
        var n = t.alternate;
        if (((e = t.return), t.flags & 32768)) {
          if (((n = zg(n, t)), n !== null)) {
            ((n.flags &= 32767), (ae = n));
            return;
          }
          if (e !== null) ((e.flags |= 32768), (e.subtreeFlags = 0), (e.deletions = null));
          else {
            ((le = 6), (ae = null));
            return;
          }
        } else if (((n = _g(n, t, We)), n !== null)) {
          ae = n;
          return;
        }
        if (((t = t.sibling), t !== null)) {
          ae = t;
          return;
        }
        ae = t = e;
      } while (t !== null);
      le === 0 && (le = 5);
    }
    function In(e, t, n) {
      var r = G,
        i = Qe.transition;
      try {
        ((Qe.transition = null), (G = 1), Yg(e, t, n, r));
      } finally {
        ((Qe.transition = i), (G = r));
      }
      return null;
    }
    function Yg(e, t, n, r) {
      do br();
      while (tn !== null);
      if (_ & 6) throw Error(P(327));
      n = e.finishedWork;
      var i = e.finishedLanes;
      if (n === null) return null;
      if (((e.finishedWork = null), (e.finishedLanes = 0), n === e.current)) throw Error(P(177));
      ((e.callbackNode = null), (e.callbackPriority = 0));
      var o = n.lanes | n.childLanes;
      if (
        (Rh(e, o),
        e === ue && ((ae = ue = null), (pe = 0)),
        (!(n.subtreeFlags & 2064) && !(n.flags & 2064)) ||
          Bo ||
          ((Bo = !0),
          Uf(Qo, function () {
            return (br(), null);
          })),
        (o = (n.flags & 15990) !== 0),
        n.subtreeFlags & 15990 || o)
      ) {
        ((o = Qe.transition), (Qe.transition = null));
        var s = G;
        G = 1;
        var l = _;
        ((_ |= 4),
          (dc.current = null),
          Ug(e, n),
          Nf(n, e),
          yg(ll),
          (Yo = !!sl),
          (ll = sl = null),
          (e.current = n),
          jg(n, e, i),
          Sh(),
          (_ = l),
          (G = s),
          (Qe.transition = o));
      } else e.current = n;
      if (
        (Bo && ((Bo = !1), (tn = e), (da = i)),
        (o = e.pendingLanes),
        o === 0 && (ln = null),
        kh(n.stateNode, r),
        Ne(e, oe()),
        t !== null)
      )
        for (r = e.onRecoverableError, n = 0; n < t.length; n++)
          ((i = t[n]), r(i.value, { componentStack: i.stack, digest: i.digest }));
      if (ua) throw ((ua = !1), (e = Il), (Il = null), e);
      return (
        da & 1 && e.tag !== 0 && br(),
        (o = e.pendingLanes),
        o & 1 ? (e === xl ? gi++ : ((gi = 0), (xl = e))) : (gi = 0),
        gn(),
        null
      );
    }
    function br() {
      if (tn !== null) {
        var e = A0(da),
          t = Qe.transition,
          n = G;
        try {
          if (((Qe.transition = null), (G = 16 > e ? 16 : e), tn === null)) var r = !1;
          else {
            if (((e = tn), (tn = null), (da = 0), _ & 6)) throw Error(P(331));
            var i = _;
            for (_ |= 4, x = e.current; x !== null;) {
              var o = x,
                s = o.child;
              if (x.flags & 16) {
                var l = o.deletions;
                if (l !== null) {
                  for (var c = 0; c < l.length; c++) {
                    var h = l[c];
                    for (x = h; x !== null;) {
                      var v = x;
                      switch (v.tag) {
                        case 0:
                        case 11:
                        case 15:
                          pi(8, v, o);
                      }
                      var A = v.child;
                      if (A !== null) ((A.return = v), (x = A));
                      else
                        for (; x !== null;) {
                          v = x;
                          var y = v.sibling,
                            E = v.return;
                          if ((Rf(v), v === h)) {
                            x = null;
                            break;
                          }
                          if (y !== null) {
                            ((y.return = E), (x = y));
                            break;
                          }
                          x = E;
                        }
                    }
                  }
                  var b = o.alternate;
                  if (b !== null) {
                    var k = b.child;
                    if (k !== null) {
                      b.child = null;
                      do {
                        var L = k.sibling;
                        ((k.sibling = null), (k = L));
                      } while (k !== null);
                    }
                  }
                  x = o;
                }
              }
              if (o.subtreeFlags & 2064 && s !== null) ((s.return = o), (x = s));
              else
                e: for (; x !== null;) {
                  if (((o = x), o.flags & 2048))
                    switch (o.tag) {
                      case 0:
                      case 11:
                      case 15:
                        pi(9, o, o.return);
                    }
                  var f = o.sibling;
                  if (f !== null) {
                    ((f.return = o.return), (x = f));
                    break e;
                  }
                  x = o.return;
                }
            }
            var u = e.current;
            for (x = u; x !== null;) {
              s = x;
              var p = s.child;
              if (s.subtreeFlags & 2064 && p !== null) ((p.return = s), (x = p));
              else
                e: for (s = u; x !== null;) {
                  if (((l = x), l.flags & 2048))
                    try {
                      switch (l.tag) {
                        case 0:
                        case 11:
                        case 15:
                          Sa(9, l);
                      }
                    } catch (I) {
                      ie(l, l.return, I);
                    }
                  if (l === s) {
                    x = null;
                    break e;
                  }
                  var C = l.sibling;
                  if (C !== null) {
                    ((C.return = l.return), (x = C));
                    break e;
                  }
                  x = l.return;
                }
            }
            if (((_ = i), gn(), bt && typeof bt.onPostCommitFiberRoot == "function"))
              try {
                bt.onPostCommitFiberRoot(ha, e);
              } catch {}
            r = !0;
          }
          return r;
        } finally {
          ((G = n), (Qe.transition = t));
        }
      }
      return !1;
    }
    function $d(e, t, n) {
      ((t = Tr(n, t)), (t = bf(e, t, 1)), (e = sn(e, t, 1)), (t = Pe()), e !== null && (Bi(e, 1, t), Ne(e, t)));
    }
    function ie(e, t, n) {
      if (e.tag === 3) $d(e, e, n);
      else
        for (; t !== null;) {
          if (t.tag === 3) {
            $d(t, e, n);
            break;
          } else if (t.tag === 1) {
            var r = t.stateNode;
            if (
              typeof t.type.getDerivedStateFromError == "function" ||
              (typeof r.componentDidCatch == "function" && (ln === null || !ln.has(r)))
            ) {
              ((e = Tr(n, e)), (e = Cf(t, e, 1)), (t = sn(t, e, 1)), (e = Pe()), t !== null && (Bi(t, 1, e), Ne(t, e)));
              break;
            }
          }
          t = t.return;
        }
    }
    function Jg(e, t, n) {
      var r = e.pingCache;
      (r !== null && r.delete(t),
        (t = Pe()),
        (e.pingedLanes |= e.suspendedLanes & n),
        ue === e &&
          (pe & n) === n &&
          (le === 4 || (le === 3 && (pe & 130023424) === pe && 500 > oe() - pc) ? Mn(e, 0) : (fc |= n)),
        Ne(e, t));
    }
    function zf(e, t) {
      t === 0 && (e.mode & 1 ? ((t = Ao), (Ao <<= 1), !(Ao & 130023424) && (Ao = 4194304)) : (t = 1));
      var n = Pe();
      ((e = Bt(e, t)), e !== null && (Bi(e, t, n), Ne(e, n)));
    }
    function qg(e) {
      var t = e.memoizedState,
        n = 0;
      (t !== null && (n = t.retryLane), zf(e, n));
    }
    function Xg(e, t) {
      var n = 0;
      switch (e.tag) {
        case 13:
          var r = e.stateNode,
            i = e.memoizedState;
          i !== null && (n = i.retryLane);
          break;
        case 19:
          r = e.stateNode;
          break;
        default:
          throw Error(P(314));
      }
      (r !== null && r.delete(t), zf(e, n));
    }
    var Gf;
    Gf = function (e, t, n) {
      if (e !== null)
        if (e.memoizedProps !== t.pendingProps || Me.current) Re = !0;
        else {
          if (!(e.lanes & n) && !(t.flags & 128)) return ((Re = !1), Hg(e, t, n));
          Re = !!(e.flags & 131072);
        }
      else ((Re = !1), q && t.flags & 1048576 && V0(t, na, t.index));
      switch (((t.lanes = 0), t.tag)) {
        case 2:
          var r = t.type;
          (_o(e, t), (e = t.pendingProps));
          var i = Sr(t, Ce.current);
          (Ar(t, n), (i = ac(null, t, r, e, i, n)));
          var o = sc();
          return (
            (t.flags |= 1),
            typeof i == "object" && i !== null && typeof i.render == "function" && i.$$typeof === void 0
              ? ((t.tag = 1),
                (t.memoizedState = null),
                (t.updateQueue = null),
                Be(r) ? ((o = !0), ea(t)) : (o = !1),
                (t.memoizedState = i.state !== null && i.state !== void 0 ? i.state : null),
                tc(t),
                (i.updater = Ca),
                (t.stateNode = i),
                (i._reactInternals = t),
                yl(t, r, e, n),
                (t = bl(null, t, r, !0, o, n)))
              : ((t.tag = 0), q && o && Kl(t), we(null, t, i, n), (t = t.child)),
            t
          );
        case 16:
          r = t.elementType;
          e: {
            switch (
              (_o(e, t),
              (e = t.pendingProps),
              (i = r._init),
              (r = i(r._payload)),
              (t.type = r),
              (i = t.tag = em(r)),
              (e = nt(r, e)),
              i)
            ) {
              case 0:
                t = Al(null, t, r, e, n);
                break e;
              case 1:
                t = Wd(null, t, r, e, n);
                break e;
              case 11:
                t = Nd(null, t, r, e, n);
                break e;
              case 14:
                t = Dd(null, t, r, nt(r.type, e), n);
                break e;
            }
            throw Error(P(306, r, ""));
          }
          return t;
        case 0:
          return ((r = t.type), (i = t.pendingProps), (i = t.elementType === r ? i : nt(r, i)), Al(e, t, r, i, n));
        case 1:
          return ((r = t.type), (i = t.pendingProps), (i = t.elementType === r ? i : nt(r, i)), Wd(e, t, r, i, n));
        case 3:
          e: {
            if ((kf(t), e === null)) throw Error(P(387));
            ((r = t.pendingProps), (o = t.memoizedState), (i = o.element), q0(e, t), oa(t, r, null, n));
            var s = t.memoizedState;
            if (((r = s.element), o.isDehydrated))
              if (
                ((o = {
                  element: r,
                  isDehydrated: !1,
                  cache: s.cache,
                  pendingSuspenseBoundaries: s.pendingSuspenseBoundaries,
                  transitions: s.transitions,
                }),
                (t.updateQueue.baseState = o),
                (t.memoizedState = o),
                t.flags & 256)
              ) {
                ((i = Tr(Error(P(423)), t)), (t = Od(e, t, r, n, i)));
                break e;
              } else if (r !== i) {
                ((i = Tr(Error(P(424)), t)), (t = Od(e, t, r, n, i)));
                break e;
              } else
                for (
                  Oe = an(t.stateNode.containerInfo.firstChild),
                    Fe = t,
                    q = !0,
                    it = null,
                    n = Y0(t, null, r, n),
                    t.child = n;
                  n;
                )
                  ((n.flags = (n.flags & -3) | 4096), (n = n.sibling));
            else {
              if ((wr(), r === i)) {
                t = Nt(e, t, n);
                break e;
              }
              we(e, t, r, n);
            }
            t = t.child;
          }
          return t;
        case 5:
          return (
            X0(t),
            e === null && hl(t),
            (r = t.type),
            (i = t.pendingProps),
            (o = e !== null ? e.memoizedProps : null),
            (s = i.children),
            cl(r, i) ? (s = null) : o !== null && cl(r, o) && (t.flags |= 32),
            Pf(e, t),
            we(e, t, s, n),
            t.child
          );
        case 6:
          return (e === null && hl(t), null);
        case 13:
          return Tf(e, t, n);
        case 4:
          return (
            nc(t, t.stateNode.containerInfo),
            (r = t.pendingProps),
            e === null ? (t.child = Pr(t, null, r, n)) : we(e, t, r, n),
            t.child
          );
        case 11:
          return ((r = t.type), (i = t.pendingProps), (i = t.elementType === r ? i : nt(r, i)), Nd(e, t, r, i, n));
        case 7:
          return (we(e, t, t.pendingProps, n), t.child);
        case 8:
          return (we(e, t, t.pendingProps.children, n), t.child);
        case 12:
          return (we(e, t, t.pendingProps.children, n), t.child);
        case 10:
          e: {
            if (
              ((r = t.type._context),
              (i = t.pendingProps),
              (o = t.memoizedProps),
              (s = i.value),
              Q(ra, r._currentValue),
              (r._currentValue = s),
              o !== null)
            )
              if (st(o.value, s)) {
                if (o.children === i.children && !Me.current) {
                  t = Nt(e, t, n);
                  break e;
                }
              } else
                for (o = t.child, o !== null && (o.return = t); o !== null;) {
                  var l = o.dependencies;
                  if (l !== null) {
                    s = o.child;
                    for (var c = l.firstContext; c !== null;) {
                      if (c.context === r) {
                        if (o.tag === 1) {
                          ((c = Lt(-1, n & -n)), (c.tag = 2));
                          var h = o.updateQueue;
                          if (h !== null) {
                            h = h.shared;
                            var v = h.pending;
                            (v === null ? (c.next = c) : ((c.next = v.next), (v.next = c)), (h.pending = c));
                          }
                        }
                        ((o.lanes |= n),
                          (c = o.alternate),
                          c !== null && (c.lanes |= n),
                          gl(o.return, n, t),
                          (l.lanes |= n));
                        break;
                      }
                      c = c.next;
                    }
                  } else if (o.tag === 10) s = o.type === t.type ? null : o.child;
                  else if (o.tag === 18) {
                    if (((s = o.return), s === null)) throw Error(P(341));
                    ((s.lanes |= n), (l = s.alternate), l !== null && (l.lanes |= n), gl(s, n, t), (s = o.sibling));
                  } else s = o.child;
                  if (s !== null) s.return = o;
                  else
                    for (s = o; s !== null;) {
                      if (s === t) {
                        s = null;
                        break;
                      }
                      if (((o = s.sibling), o !== null)) {
                        ((o.return = s.return), (s = o));
                        break;
                      }
                      s = s.return;
                    }
                  o = s;
                }
            (we(e, t, i.children, n), (t = t.child));
          }
          return t;
        case 9:
          return (
            (i = t.type),
            (r = t.pendingProps.children),
            Ar(t, n),
            (i = Ke(i)),
            (r = r(i)),
            (t.flags |= 1),
            we(e, t, r, n),
            t.child
          );
        case 14:
          return ((r = t.type), (i = nt(r, t.pendingProps)), (i = nt(r.type, i)), Dd(e, t, r, i, n));
        case 15:
          return Sf(e, t, t.type, t.pendingProps, n);
        case 17:
          return (
            (r = t.type),
            (i = t.pendingProps),
            (i = t.elementType === r ? i : nt(r, i)),
            _o(e, t),
            (t.tag = 1),
            Be(r) ? ((e = !0), ea(t)) : (e = !1),
            Ar(t, n),
            Af(t, r, i),
            yl(t, r, i, n),
            bl(null, t, r, !0, e, n)
          );
        case 19:
          return Ef(e, t, n);
        case 22:
          return wf(e, t, n);
      }
      throw Error(P(156, t.tag));
    };
    function Uf(e, t) {
      return g0(e, t);
    }
    function Zg(e, t, n, r) {
      ((this.tag = e),
        (this.key = n),
        (this.sibling = this.child = this.return = this.stateNode = this.type = this.elementType = null),
        (this.index = 0),
        (this.ref = null),
        (this.pendingProps = t),
        (this.dependencies = this.memoizedState = this.updateQueue = this.memoizedProps = null),
        (this.mode = r),
        (this.subtreeFlags = this.flags = 0),
        (this.deletions = null),
        (this.childLanes = this.lanes = 0),
        (this.alternate = null));
    }
    function $e(e, t, n, r) {
      return new Zg(e, t, n, r);
    }
    function yc(e) {
      return ((e = e.prototype), !(!e || !e.isReactComponent));
    }
    function em(e) {
      if (typeof e == "function") return yc(e) ? 1 : 0;
      if (e != null) {
        if (((e = e.$$typeof), e === Wl)) return 11;
        if (e === Ol) return 14;
      }
      return 2;
    }
    function un(e, t) {
      var n = e.alternate;
      return (
        n === null
          ? ((n = $e(e.tag, t, e.key, e.mode)),
            (n.elementType = e.elementType),
            (n.type = e.type),
            (n.stateNode = e.stateNode),
            (n.alternate = e),
            (e.alternate = n))
          : ((n.pendingProps = t), (n.type = e.type), (n.flags = 0), (n.subtreeFlags = 0), (n.deletions = null)),
        (n.flags = e.flags & 14680064),
        (n.childLanes = e.childLanes),
        (n.lanes = e.lanes),
        (n.child = e.child),
        (n.memoizedProps = e.memoizedProps),
        (n.memoizedState = e.memoizedState),
        (n.updateQueue = e.updateQueue),
        (t = e.dependencies),
        (n.dependencies = t === null ? null : { lanes: t.lanes, firstContext: t.firstContext }),
        (n.sibling = e.sibling),
        (n.index = e.index),
        (n.ref = e.ref),
        n
      );
    }
    function Uo(e, t, n, r, i, o) {
      var s = 2;
      if (((r = e), typeof e == "function")) yc(e) && (s = 1);
      else if (typeof e == "string") s = 5;
      else
        e: switch (e) {
          case ir:
            return Bn(n.children, i, o, t);
          case Dl:
            ((s = 8), (i |= 8));
            break;
          case zs:
            return ((e = $e(12, n, t, i | 2)), (e.elementType = zs), (e.lanes = o), e);
          case Gs:
            return ((e = $e(13, n, t, i)), (e.elementType = Gs), (e.lanes = o), e);
          case Us:
            return ((e = $e(19, n, t, i)), (e.elementType = Us), (e.lanes = o), e);
          case Xd:
            return Pa(n, i, o, t);
          default:
            if (typeof e == "object" && e !== null)
              switch (e.$$typeof) {
                case Jd:
                  s = 10;
                  break e;
                case qd:
                  s = 9;
                  break e;
                case Wl:
                  s = 11;
                  break e;
                case Ol:
                  s = 14;
                  break e;
                case Jt:
                  ((s = 16), (r = null));
                  break e;
              }
            throw Error(P(130, e == null ? e : typeof e, ""));
        }
      return ((t = $e(s, n, t, i)), (t.elementType = e), (t.type = r), (t.lanes = o), t);
    }
    function Bn(e, t, n, r) {
      return ((e = $e(7, e, r, t)), (e.lanes = n), e);
    }
    function Pa(e, t, n, r) {
      return ((e = $e(22, e, r, t)), (e.elementType = Xd), (e.lanes = n), (e.stateNode = { isHidden: !1 }), e);
    }
    function Fs(e, t, n) {
      return ((e = $e(6, e, null, t)), (e.lanes = n), e);
    }
    function Hs(e, t, n) {
      return (
        (t = $e(4, e.children !== null ? e.children : [], e.key, t)),
        (t.lanes = n),
        (t.stateNode = { containerInfo: e.containerInfo, pendingChildren: null, implementation: e.implementation }),
        t
      );
    }
    function tm(e, t, n, r, i) {
      ((this.tag = t),
        (this.containerInfo = e),
        (this.finishedWork = this.pingCache = this.current = this.pendingChildren = null),
        (this.timeoutHandle = -1),
        (this.callbackNode = this.pendingContext = this.context = null),
        (this.callbackPriority = 0),
        (this.eventTimes = Ss(0)),
        (this.expirationTimes = Ss(-1)),
        (this.entangledLanes =
          this.finishedLanes =
          this.mutableReadLanes =
          this.expiredLanes =
          this.pingedLanes =
          this.suspendedLanes =
          this.pendingLanes =
            0),
        (this.entanglements = Ss(0)),
        (this.identifierPrefix = r),
        (this.onRecoverableError = i),
        (this.mutableSourceEagerHydrationData = null));
    }
    function vc(e, t, n, r, i, o, s, l, c) {
      return (
        (e = new tm(e, t, n, l, c)),
        t === 1 ? ((t = 1), o === !0 && (t |= 8)) : (t = 0),
        (o = $e(3, null, null, t)),
        (e.current = o),
        (o.stateNode = e),
        (o.memoizedState = {
          element: r,
          isDehydrated: n,
          cache: null,
          transitions: null,
          pendingSuspenseBoundaries: null,
        }),
        tc(o),
        e
      );
    }
    function nm(e, t, n) {
      var r = 3 < arguments.length && arguments[3] !== void 0 ? arguments[3] : null;
      return { $$typeof: rr, key: r == null ? null : "" + r, children: e, containerInfo: t, implementation: n };
    }
    function jf(e) {
      if (!e) return fn;
      e = e._reactInternals;
      e: {
        if (_n(e) !== e || e.tag !== 1) throw Error(P(170));
        var t = e;
        do {
          switch (t.tag) {
            case 3:
              t = t.stateNode.context;
              break e;
            case 1:
              if (Be(t.type)) {
                t = t.stateNode.__reactInternalMemoizedMergedChildContext;
                break e;
              }
          }
          t = t.return;
        } while (t !== null);
        throw Error(P(171));
      }
      if (e.tag === 1) {
        var n = e.type;
        if (Be(n)) return U0(e, n, t);
      }
      return t;
    }
    function Vf(e, t, n, r, i, o, s, l, c) {
      return (
        (e = vc(n, r, !0, e, i, o, s, l, c)),
        (e.context = jf(null)),
        (n = e.current),
        (r = Pe()),
        (i = cn(n)),
        (o = Lt(r, i)),
        (o.callback = t ?? null),
        sn(n, o, i),
        (e.current.lanes = i),
        Bi(e, i, r),
        Ne(e, r),
        e
      );
    }
    function ka(e, t, n, r) {
      var i = t.current,
        o = Pe(),
        s = cn(i);
      return (
        (n = jf(n)),
        t.context === null ? (t.context = n) : (t.pendingContext = n),
        (t = Lt(o, s)),
        (t.payload = { element: e }),
        (r = r === void 0 ? null : r),
        r !== null && (t.callback = r),
        (e = sn(i, t, s)),
        e !== null && (at(e, i, s, o), Oo(e, i, s)),
        s
      );
    }
    function pa(e) {
      if (((e = e.current), !e.child)) return null;
      switch (e.child.tag) {
        case 5:
          return e.child.stateNode;
        default:
          return e.child.stateNode;
      }
    }
    function Qd(e, t) {
      if (((e = e.memoizedState), e !== null && e.dehydrated !== null)) {
        var n = e.retryLane;
        e.retryLane = n !== 0 && n < t ? n : t;
      }
    }
    function Ac(e, t) {
      (Qd(e, t), (e = e.alternate) && Qd(e, t));
    }
    function rm() {
      return null;
    }
    var $f =
      typeof reportError == "function"
        ? reportError
        : function (e) {
            console.error(e);
          };
    function bc(e) {
      this._internalRoot = e;
    }
    Ta.prototype.render = bc.prototype.render = function (e) {
      var t = this._internalRoot;
      if (t === null) throw Error(P(409));
      ka(e, t, null, null);
    };
    Ta.prototype.unmount = bc.prototype.unmount = function () {
      var e = this._internalRoot;
      if (e !== null) {
        this._internalRoot = null;
        var t = e.containerInfo;
        (Fn(function () {
          ka(null, e, null, null);
        }),
          (t[Mt] = null));
      }
    };
    function Ta(e) {
      this._internalRoot = e;
    }
    Ta.prototype.unstable_scheduleHydration = function (e) {
      if (e) {
        var t = S0();
        e = { blockedOn: null, target: e, priority: t };
        for (var n = 0; n < Xt.length && t !== 0 && t < Xt[n].priority; n++);
        (Xt.splice(n, 0, e), n === 0 && P0(e));
      }
    };
    function Cc(e) {
      return !(!e || (e.nodeType !== 1 && e.nodeType !== 9 && e.nodeType !== 11));
    }
    function Ea(e) {
      return !(
        !e ||
        (e.nodeType !== 1 &&
          e.nodeType !== 9 &&
          e.nodeType !== 11 &&
          (e.nodeType !== 8 || e.nodeValue !== " react-mount-point-unstable "))
      );
    }
    function Kd() {}
    function im(e, t, n, r, i) {
      if (i) {
        if (typeof r == "function") {
          var o = r;
          r = function () {
            var h = pa(s);
            o.call(h);
          };
        }
        var s = Vf(t, r, e, 0, null, !1, !1, "", Kd);
        return ((e._reactRootContainer = s), (e[Mt] = s.current), Pi(e.nodeType === 8 ? e.parentNode : e), Fn(), s);
      }
      for (; (i = e.lastChild);) e.removeChild(i);
      if (typeof r == "function") {
        var l = r;
        r = function () {
          var h = pa(c);
          l.call(h);
        };
      }
      var c = vc(e, 0, !1, null, null, !1, !1, "", Kd);
      return (
        (e._reactRootContainer = c),
        (e[Mt] = c.current),
        Pi(e.nodeType === 8 ? e.parentNode : e),
        Fn(function () {
          ka(t, c, n, r);
        }),
        c
      );
    }
    function Ia(e, t, n, r, i) {
      var o = n._reactRootContainer;
      if (o) {
        var s = o;
        if (typeof i == "function") {
          var l = i;
          i = function () {
            var c = pa(s);
            l.call(c);
          };
        }
        ka(t, s, e, i);
      } else s = im(n, t, e, i, r);
      return pa(s);
    }
    b0 = function (e) {
      switch (e.tag) {
        case 3:
          var t = e.stateNode;
          if (t.current.memoizedState.isDehydrated) {
            var n = oi(t.pendingLanes);
            n !== 0 && (_l(t, n | 1), Ne(t, oe()), !(_ & 6) && ((Er = oe() + 500), gn()));
          }
          break;
        case 13:
          (Fn(function () {
            var r = Bt(e, 1);
            if (r !== null) {
              var i = Pe();
              at(r, e, 1, i);
            }
          }),
            Ac(e, 1));
      }
    };
    zl = function (e) {
      if (e.tag === 13) {
        var t = Bt(e, 134217728);
        if (t !== null) {
          var n = Pe();
          at(t, e, 134217728, n);
        }
        Ac(e, 134217728);
      }
    };
    C0 = function (e) {
      if (e.tag === 13) {
        var t = cn(e),
          n = Bt(e, t);
        if (n !== null) {
          var r = Pe();
          at(n, e, t, r);
        }
        Ac(e, t);
      }
    };
    S0 = function () {
      return G;
    };
    w0 = function (e, t) {
      var n = G;
      try {
        return ((G = e), t());
      } finally {
        G = n;
      }
    };
    Zs = function (e, t, n) {
      switch (t) {
        case "input":
          if (($s(e, n), (t = n.name), n.type === "radio" && t != null)) {
            for (n = e; n.parentNode;) n = n.parentNode;
            for (
              n = n.querySelectorAll("input[name=" + JSON.stringify("" + t) + '][type="radio"]'), t = 0;
              t < n.length;
              t++
            ) {
              var r = n[t];
              if (r !== e && r.form === e.form) {
                var i = va(r);
                if (!i) throw Error(P(90));
                (e0(r), $s(r, i));
              }
            }
          }
          break;
        case "textarea":
          n0(e, n);
          break;
        case "select":
          ((t = n.value), t != null && gr(e, !!n.multiple, t, !1));
      }
    };
    c0 = hc;
    u0 = Fn;
    var om = { usingClientEntryPoint: !1, Events: [Di, lr, va, s0, l0, hc] },
      ti = { findFiberByHostInstance: xn, bundleType: 0, version: "18.3.1", rendererPackageName: "react-dom" },
      am = {
        bundleType: ti.bundleType,
        version: ti.version,
        rendererPackageName: ti.rendererPackageName,
        rendererConfig: ti.rendererConfig,
        overrideHookState: null,
        overrideHookStateDeletePath: null,
        overrideHookStateRenamePath: null,
        overrideProps: null,
        overridePropsDeletePath: null,
        overridePropsRenamePath: null,
        setErrorHandler: null,
        setSuspenseHandler: null,
        scheduleUpdate: null,
        currentDispatcherRef: Dt.ReactCurrentDispatcher,
        findHostInstanceByFiber: function (e) {
          return ((e = p0(e)), e === null ? null : e.stateNode);
        },
        findFiberByHostInstance: ti.findFiberByHostInstance || rm,
        findHostInstancesForRefresh: null,
        scheduleRefresh: null,
        scheduleRoot: null,
        setRefreshHandler: null,
        getCurrentFiber: null,
        reconcilerVersion: "18.3.1-next-f1338f8080-20240426",
      };
    if (
      typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ < "u" &&
      ((ni = __REACT_DEVTOOLS_GLOBAL_HOOK__), !ni.isDisabled && ni.supportsFiber)
    )
      try {
        ((ha = ni.inject(am)), (bt = ni));
      } catch {}
    var ni;
    ze.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = om;
    ze.createPortal = function (e, t) {
      var n = 2 < arguments.length && arguments[2] !== void 0 ? arguments[2] : null;
      if (!Cc(t)) throw Error(P(200));
      return nm(e, t, null, n);
    };
    ze.createRoot = function (e, t) {
      if (!Cc(e)) throw Error(P(299));
      var n = !1,
        r = "",
        i = $f;
      return (
        t != null &&
          (t.unstable_strictMode === !0 && (n = !0),
          t.identifierPrefix !== void 0 && (r = t.identifierPrefix),
          t.onRecoverableError !== void 0 && (i = t.onRecoverableError)),
        (t = vc(e, 1, !1, null, null, n, !1, r, i)),
        (e[Mt] = t.current),
        Pi(e.nodeType === 8 ? e.parentNode : e),
        new bc(t)
      );
    };
    ze.findDOMNode = function (e) {
      if (e == null) return null;
      if (e.nodeType === 1) return e;
      var t = e._reactInternals;
      if (t === void 0)
        throw typeof e.render == "function" ? Error(P(188)) : ((e = Object.keys(e).join(",")), Error(P(268, e)));
      return ((e = p0(t)), (e = e === null ? null : e.stateNode), e);
    };
    ze.flushSync = function (e) {
      return Fn(e);
    };
    ze.hydrate = function (e, t, n) {
      if (!Ea(t)) throw Error(P(200));
      return Ia(null, e, t, !0, n);
    };
    ze.hydrateRoot = function (e, t, n) {
      if (!Cc(e)) throw Error(P(405));
      var r = (n != null && n.hydratedSources) || null,
        i = !1,
        o = "",
        s = $f;
      if (
        (n != null &&
          (n.unstable_strictMode === !0 && (i = !0),
          n.identifierPrefix !== void 0 && (o = n.identifierPrefix),
          n.onRecoverableError !== void 0 && (s = n.onRecoverableError)),
        (t = Vf(t, null, e, 1, n ?? null, i, !1, o, s)),
        (e[Mt] = t.current),
        Pi(e),
        r)
      )
        for (e = 0; e < r.length; e++)
          ((n = r[e]),
            (i = n._getVersion),
            (i = i(n._source)),
            t.mutableSourceEagerHydrationData == null
              ? (t.mutableSourceEagerHydrationData = [n, i])
              : t.mutableSourceEagerHydrationData.push(n, i));
      return new Ta(t);
    };
    ze.render = function (e, t, n) {
      if (!Ea(t)) throw Error(P(200));
      return Ia(null, e, t, !1, n);
    };
    ze.unmountComponentAtNode = function (e) {
      if (!Ea(e)) throw Error(P(40));
      return e._reactRootContainer
        ? (Fn(function () {
            Ia(null, null, e, !1, function () {
              ((e._reactRootContainer = null), (e[Mt] = null));
            });
          }),
          !0)
        : !1;
    };
    ze.unstable_batchedUpdates = hc;
    ze.unstable_renderSubtreeIntoContainer = function (e, t, n, r) {
      if (!Ea(n)) throw Error(P(200));
      if (e == null || e._reactInternals === void 0) throw Error(P(38));
      return Ia(e, t, n, !1, r);
    };
    ze.version = "18.3.1-next-f1338f8080-20240426";
  });
  var Jf = gt((R2, Yf) => {
    "use strict";
    function Kf() {
      if (!(
        typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ > "u" || typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE != "function"
      ))
        try {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.checkDCE(Kf);
        } catch (e) {
          console.error(e);
        }
    }
    (Kf(), (Yf.exports = Qf()));
  });
  var Xf = gt((Sc) => {
    "use strict";
    var qf = Jf();
    ((Sc.createRoot = qf.createRoot), (Sc.hydrateRoot = qf.hydrateRoot));
    var M2;
  });
  var Zf = gt(() => {
    window.React = ls();
    window.ReactDOM = Xf();
  });
  var Up = gt(() => {
    var { useState: U, useRef: Wt, useEffect: St, useLayoutEffect: sm } = React;
    // Rev 51: keys pressed on a control inside a clickable path card stay with that control and do not reach the card.
    var stopInnerKey = (e) => {
      e.stopPropagation();
    };
    function lm(e) {
      return React.createElement(
        "div",
        {
          style: {
            fontFamily: "'Source Sans 3', Arial, sans-serif",
            color: "#3A3A36",
            background: "#F4F2ED",
            minHeight: "100vh",
            padding: "16px 20px 40px",
          },
        },
        e.title
          ? React.createElement(
              "h1",
              {
                style: {
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontSize: 32,
                  fontWeight: 700,
                  color: "#1C1C1A",
                  margin: "0 0 8px",
                },
              },
              e.title,
            )
          : null,
        e.summary
          ? React.createElement(
              "p",
              { style: { fontSize: 13, lineHeight: 1.5, margin: "0 0 20px", maxWidth: 800 } },
              e.summary,
            )
          : null,
        e.children,
      );
    }
    var g = {
        paper: "#F4F2ED",
        ink: "#1C1C1A",
        body: "#3A3A36",
        muted: "#5C5C55",
        white: "#FFFFFF",
        subtle: "#F7F5F1",
        border: "rgba(28,28,26,.14)",
        borderStrong: "rgba(28,28,26,.30)",
        cobalt: "#0047AB",
        seal: "#002F6D",
        sealPress: "#001843",
        conn: "#8FA8C8",
        head: "#E6EEF7",
        gold: "#E8C35A",
        goldSoft: "#F5E6B5",
      },
      Sp = "#F5FAFF",
      cm = "#FFFFFF",
      um = "#EEF6FB",
      dm = "linear-gradient(180deg, " + cm + " 0, " + Sp + " 30rem, " + um + " 100%)",
      O = "'Source Sans 3', Arial, sans-serif",
      ep = "'Playfair Display', Georgia, serif",
      H = 13,
      Hi = 11,
      Ot = 38.6875,
      wt = 15.34375,
      fm = 32,
      tp = 20 + H * 3,
      Br = 200,
      re = 4,
      pm = 28,
      W2 = Br + pm,
      xa = { ax: 95.475, ay: 52.85, cx: 65, cy: 72 },
      hm = 60;
    function np(e) {
      let t = Wt(null),
        [n, r] = U(!1),
        i = e.lines || 2,
        o = e.showLess !== !1;
      St(() => {
        let c = t.current;
        if (!c) return;
        let h = () => {
          if (e.open) {
            r(!0);
            return;
          }
          let A = i === 1 ? c.scrollWidth > c.clientWidth + 1 : c.scrollHeight > c.clientHeight + 1;
          r((y) => (y === A ? y : A));
        };
        h();
        let v = typeof ResizeObserver < "u" ? new ResizeObserver(h) : null;
        return (
          v && v.observe(c),
          () => {
            v && v.disconnect();
          }
        );
      }, [e.open, e.children, i]);
      let s = {
          background: "none",
          border: 0,
          padding: 0,
          margin: 0,
          cursor: "pointer",
          fontFamily: O,
          fontSize: H,
          fontWeight: 400,
          lineHeight: 1.5,
          color: g.cobalt,
          textDecoration: "none",
        },
        l =
          i === 1
            ? {
                overflow: "hidden",
                whiteSpace: "nowrap",
                textOverflow: "clip",
                overflowWrap: "normal",
                height: H * 1.5,
                paddingRight: n ? 14 : 0,
              }
            : {
                display: "-webkit-box",
                WebkitLineClamp: 2,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                height: H * 3,
                overflowWrap: "anywhere",
              };
      return React.createElement(
        "div",
        { style: { position: "relative", flex: "1 1 auto", minWidth: 0 } },
        React.createElement(
          "div",
          {
            ref: t,
            style: {
              fontFamily: O,
              fontSize: H,
              fontWeight: 400,
              lineHeight: 1.5,
              ...(e.open ? { overflowWrap: "anywhere" } : l),
            },
          },
          e.children,
        ),
        n && !e.open
          ? React.createElement(
              "button",
              {
                type: "button",
                "aria-label": i === 1 ? "Show the rest of this row" : "Show the rest of this card",
                "aria-expanded": !1,
                onClick: (c) => {
                  (c.stopPropagation(), c.preventDefault(), e.onToggle());
                },
                style: { ...s, position: "absolute", right: 0, bottom: 0, paddingLeft: 4, background: e.bg },
              },
              "\u2026",
            )
          : null,
        e.open && o
          ? React.createElement(
              "button",
              {
                type: "button",
                "aria-label": "Show less",
                "aria-expanded": !0,
                onClick: (c) => {
                  (c.stopPropagation(), c.preventDefault(), e.onToggle());
                },
                style: { ...s, marginLeft: 6 },
              },
              "less",
            )
          : null,
      );
    }
    var rp = "https://cpl-initiative.github.io/cpl-project-tracker/#cpl-pathways/college/Cerritos%20College",
      X = "International Association of Bridge, Structural, Ornamental and Reinforcing Iron Workers",
      Ie = {
        "IWAP 40.07": {
          t: "FIW - Orientation",
          u: "4 units",
          x: [
            ["FIW Orientation", "Credit by exam", "MAPCXA-FO-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 1", "", "MAPICA-RA4P-1-001"],
          ],
        },
        "IWAP 40.50": {
          t: "IW - Mixed Base - Reinforcing",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Mixed Base", "Credit by exam", "MAPCXA-IMB-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 1", "", "MAPICA-RA4P-1-001"],
          ],
        },
        "IWAP 40.56": {
          t: "IW - Trade Science/Ironworker History",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Ironworker History", "Credit by exam", "MAPCXA-IH-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 7", "", "MAPICA-RA4P6-1-001"],
            ["Ironworker Apprenticeship \u2014 Structural, Period 7", "", "MAPICA-SA4P6-1-001"],
          ],
        },
        "IWAP 40.63": {
          t: "IW - Structural Lead Hazard",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Lead Hazard", "Credit by exam", "MAPCXA-ILH-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 4", "", "MAPICA-RA4P3-1-001"],
            ["Ironworker Apprenticeship \u2014 Structural, Period 4", "", "MAPICA-SA4P3-1-001"],
          ],
        },
        "IWAP 40.09": {
          t: "IW - GEN Rigging",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 General Rigging", "Credit by exam", "MAPCXA-IGR-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 3", "", "MAPICA-RA4P2-1-001"],
            ["Ironworker Apprenticeship \u2014 Structural, Period 3", "", "MAPICA-SA4P2-1-001"],
          ],
        },
        "IWAP 40.22": {
          t: "IW - Cranes",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Cranes", "Credit by exam", "MAPCXA-I1-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 3", "", "MAPICA-RA4P2-1-001"],
            ["Ironworker Apprenticeship \u2014 Structural, Period 3", "", "MAPICA-SA4P2-1-001"],
          ],
        },
        "IWAP 40.10": {
          t: "Welding l - Reinforcing",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 4", "", "MAPICA-RA4P3-1-001"],
            ["Ironworker Apprenticeship \u2014 Structural, Period 4", "", "MAPICA-SA4P3-1-001"],
            ["Ironworker Apprenticeship \u2014 Welding 1", "", ""],
          ],
        },
        "IWAP 40.11": {
          t: "Welding ll- Reinforcing",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Welding 2", "Credit by exam", "MAPCXA-WI-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 5", "", "MAPICA-RA4P4-1-001"],
            ["Ironworker Apprenticeship \u2014 Structural, Period 5", "", "MAPICA-SA4P4-1-001"],
          ],
        },
        "IWAP 40.12": {
          t: "IW - Reinforcing Iron l",
          u: "2 units",
          x: [
            ["Reinforcing 1", "Credit by exam", "MAPCXA-RI-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 2", "", "MAPICA-RA4P1-1-001"],
          ],
        },
        "IWAP 41.03": {
          t: "IW - Reinforcing ll",
          u: "1 unit",
          x: [
            ["Ironworker Apprenticeship \u2014 Reinforcing 2", "Credit by exam", "MAPCXA-II-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 2", "", "MAPICA-RA4P1-1-001"],
          ],
        },
        "IWAP 40.15": {
          t: "IW - Post Tension l",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Post Tensioning 1", "Credit by exam", "MAPCXA-IPTI-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 6", "", "MAPICA-RA4P5-1-001"],
          ],
        },
        "IWAP 41.07": {
          t: "Post - Tension ll",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Post Tensioning 2", "Credit by exam", "MAPCXA-IPTI1-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 6", "", "MAPICA-RA4P5-1-001"],
          ],
        },
        "IWAP 40.53": {
          t: "IW - Detailing/Reinforcing Iron",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Detailing", "Credit by exam", "MAPCXA-ID-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 5", "", "MAPICA-RA4P4-1-001"],
          ],
        },
        "IWAP 40.55": {
          t: "IWS - Reinforcing Foreman Training",
          u: "2 units",
          x: [
            ["Foreman Training", "Credit by exam", "MAPCXA-FT-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 8", "", "MAPICA-RA4P7-1-001"],
          ],
        },
        "IWAP 41.08": {
          t: "IW - Post - Tension lll",
          u: "2 units",
          x: [
            ["Post Tensioning 3", "Credit by exam", "MAPCXA-PTI-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 7", "", "MAPICA-RA4P6-1-001"],
          ],
        },
        "IWAP 41.09": {
          t: "OSHA 30/Extension Review",
          u: "1.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 OSHA 30 and Extension Review", "Credit by exam", "MAPCXA-E&R-1-001"],
            ["Ironworker Apprenticeship \u2014 Reinforcing, Period 8", "", "MAPICA-RA4P7-1-001"],
          ],
        },
        "IWAP 40.21": {
          t: "Structural Steel l",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 2", "", "MAPICA-SA4P1-1-001"],
            ["Ironworker Structural Steel 1", "", ""],
          ],
        },
        "IWAP 41.06": {
          t: "IW - Structural Steel ll",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 2", "", "MAPICA-SA4P1-1-001"],
            ["Ironworker Structural Steel 2", "", ""],
          ],
        },
        "IWAP 40.05": {
          t: "IW- Welding lll",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 5", "", "MAPICA-SA4P4-1-001"],
            ["Ironworker Welding 3", "", ""],
          ],
        },
        "IWAP 40.60": {
          t: "Structural Arch Orn l",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 6", "", "MAPICA-SA4P5-1-001"],
            ["Ironworker Structural, Architectural and Ornamental 1", "", ""],
          ],
        },
        "IWAP 41.05": {
          t: "IW - Architectural ll",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 6", "", "MAPICA-SA4P5-1-001"],
            ["Ironworker Architectural 2", "", ""],
          ],
        },
        "IWAP 40.61": {
          t: "IW - Structural Precast Concrete/Qualified Rigger",
          u: "2 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 7", "", "MAPICA-SA4P6-1-001"],
            ["Ironworker Structural Precast Concrete", "", ""],
          ],
        },
        "IWAP 41.04": {
          t: "IW - Architectural lll",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 8", "", "MAPICA-SA4P7-1-001"],
            ["Ironworker Architectural 3", "", ""],
          ],
        },
        "IWAP 40.26": {
          t: "Metal Building Erection /Foreman Training",
          u: "2.5 units",
          x: [
            ["Ironworker Apprenticeship \u2014 Structural, Period 8", "", "MAPICA-SA4P7-1-001"],
            ["Metal Building Erection 1 / Foreman Training", "", ""],
          ],
        },
        "AED 36.02": {
          t: "Intro to Construction",
          u: "36 hours",
          x: [["Construction Trades Pre-Apprenticeship", "", ""]],
        },
        "AED 36.03": { t: "", u: "36 hours", x: [["Construction Trades Pre-Apprenticeship", "", ""]] },
        "AED 36.04": {
          t: "Math Building Trades Const",
          u: "36 hours",
          x: [["Construction Trades Pre-Apprenticeship", "", ""]],
        },
        "AED 80.01": {
          t: "Introduction to Electrical Trade",
          u: "80 hours",
          x: [["Construction Trades Pre-Apprenticeship", "", ""]],
        },
      },
      ip = {
        "IWAP 40.63": "American River College",
        "IWAP 41.07": "American River College",
        "IWAP 40.21": "Cuesta College",
      },
      op = Object.keys(ip).map((e) => {
        let t = Ie[e],
          n = [];
        return (
          t &&
            t.x.forEach((r) => {
              let i = [r[0], r[1], r[2]].filter((o) => !!o);
              i.length && n.push(i.join(", "));
            }),
          { id: e, code: e, title: t && t.t ? t.t : e, units: t ? t.u : "", college: ip[e], evidence: n }
        );
      }),
      gm = "https://modernstates.org/",
      mm = "no cost College-Level Examination Program (CLEP) exams",
      ym = "no cost CLEP exams",
      Ba = [
        "IWAP 40.07",
        "IWAP 40.50",
        "IWAP 40.56",
        "IWAP 40.63",
        "IWAP 40.09",
        "IWAP 40.22",
        "IWAP 40.10",
        "IWAP 40.11",
      ],
      Na = [
        "IWAP 40.12",
        "IWAP 41.03",
        "IWAP 40.15",
        "IWAP 41.07",
        "IWAP 40.53",
        "IWAP 40.55",
        "IWAP 41.08",
        "IWAP 41.09",
      ],
      Da = [
        "IWAP 40.21",
        "IWAP 41.06",
        "IWAP 40.05",
        "IWAP 40.60",
        "IWAP 41.05",
        "IWAP 40.61",
        "IWAP 41.04",
        "IWAP 40.26",
      ],
      An = [
        "IWAP 40.07",
        "IWAP 40.50",
        "IWAP 40.12",
        "IWAP 41.03",
        "IWAP 40.56",
        "IWAP 40.63",
        "IWAP 40.15",
        "IWAP 41.07",
        "IWAP 40.09",
        "IWAP 40.53",
        "IWAP 40.10",
        "IWAP 40.22",
        "IWAP 40.11",
        "IWAP 40.55",
        "IWAP 41.08",
        "IWAP 41.09",
      ],
      Vn = [
        "IWAP 40.07",
        "IWAP 40.50",
        "IWAP 40.21",
        "IWAP 41.06",
        "IWAP 40.09",
        "IWAP 40.22",
        "IWAP 40.10",
        "IWAP 40.63",
        "IWAP 40.11",
        "IWAP 40.05",
        "IWAP 40.60",
        "IWAP 41.05",
        "IWAP 40.56",
        "IWAP 40.61",
        "IWAP 41.04",
        "IWAP 40.26",
      ],
      Ht = ["AED 36.02", "AED 36.03", "AED 36.04", "AED 80.01"],
      dt = [
        {
          name: "Construction Trades Pre-Apprenticeship",
          issuer: "California Community Colleges",
          status: "Earns credit here",
          course: "AED 36.02, AED 36.03, AED 80.01 and 1 more",
          units: "Not on file",
        },
        {
          name: "Foreman Training",
          issuer: "Field Ironworkers Local 416",
          status: "Earns credit here",
          course: "IWAP 40.55",
          units: "2",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Detailing",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.53",
          units: "2",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 1",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.07, IWAP 40.50",
          units: "6",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 2",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.12, IWAP 41.03",
          units: "3",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 3",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.09, IWAP 40.22",
          units: "4",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 4",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.10, IWAP 40.63",
          units: "4.5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 5",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.53, IWAP 40.11",
          units: "4.5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 6",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.15, IWAP 41.07",
          units: "4.5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 7",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.56, IWAP 41.08",
          units: "4",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Reinforcing, Period 8",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.55, IWAP 41.09",
          units: "3.5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 2",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.21, IWAP 41.06",
          units: "4.5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 3",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.22, IWAP 40.09",
          units: "4",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 4",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.10, IWAP 40.63",
          units: "4.5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 5",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.11, IWAP 40.05",
          units: "5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 6",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 41.05, IWAP 40.60",
          units: "5",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 7",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.56, IWAP 40.61",
          units: "4",
        },
        {
          name: "Ironworker Apprenticeship \u2014 Structural, Period 8",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 41.04, IWAP 40.26",
          units: "5",
        },
        {
          name: "Ironworker Architectural 2",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 41.05",
          units: "2.5",
        },
        {
          name: "Ironworker Architectural 3",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 41.04",
          units: "2.5",
        },
        {
          name: "Ironworker Structural Steel 1",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.21",
          units: "2.5",
        },
        {
          name: "Ironworker Structural Steel 2",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 41.06",
          units: "2",
        },
        {
          name: "Ironworker Structural, Architectural and Ornamental 1",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.60",
          units: "2.5",
        },
        { name: "Ironworker Welding 3", issuer: X, status: "Earns credit here", course: "IWAP 40.05", units: "2.5" },
        {
          name: "Metal Building Erection 1 / Foreman Training",
          issuer: X,
          status: "Earns credit here",
          course: "IWAP 40.26",
          units: "2.5",
        },
        {
          name: "Algebra Intermediate",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "MATH 80",
          units: "4.5",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 80).",
        },
        {
          name: "AP 2-D Art and Design",
          issuer: "College Board",
          status: "Could be added",
          course: "ART 120",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (ART 120).",
        },
        {
          name: "AP 3-D Art and Design",
          issuer: "College Board",
          status: "Could be added",
          course: "ART 121",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (ART 121).",
        },
        {
          name: "AP Computer Science A",
          issuer: "College Board",
          status: "Could be added",
          course: "CIS 183",
          units: "4",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (CIS 183).",
        },
        {
          name: "AP Computer Science AB",
          issuer: "College Board",
          status: "Could be added",
          course: "CIS 183",
          units: "6",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (CIS 183).",
        },
        {
          name: "AP Precalculus",
          issuer: "College Board",
          status: "Could be added",
          course: "MATH 155",
          units: "4",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 155).",
        },
        {
          name: "ASE A1 \u2014 Engine Repair",
          issuer: "National Institute for Automotive Service Excellence (ASE)",
          status: "Could be added",
          course: "AUTO 110, AUTO 111",
          units: "3",
          rec: "Statewide recommendation, CPL-AI course match",
          why: "Another college already gives credit for this credential (27 colleges, 3 units at the median). Statewide recommendation and a CPL-AI course match; Cerritos College teaches AUTO 110, AUTO 111.",
        },
        {
          name: "ASE A5 \u2014 Brakes",
          issuer: "National Institute for Automotive Service Excellence (ASE)",
          status: "Could be added",
          course: "AUTO 150",
          units: "3",
          rec: "Statewide recommendation, CPL-AI course match",
          why: "Another college already gives credit for this credential (24 colleges, 3 units at the median). Statewide recommendation and a CPL-AI course match; Cerritos College teaches AUTO 150.",
        },
        {
          name: "ASE A7 \u2014 Heating and Air Conditioning",
          issuer: "National Institute for Automotive Service Excellence (ASE)",
          status: "Could be added",
          course: "AUTO 170",
          units: "3",
          rec: "Statewide recommendation, CPL-AI course match",
          why: "Another college already gives credit for this credential (23 colleges, 3 units at the median). Statewide recommendation and a CPL-AI course match; Cerritos College teaches AUTO 170.",
        },
        {
          name: "CLEP College Algebra",
          issuer: "College Board",
          status: "Could be added",
          course: "MATH 114",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 114).",
        },
        {
          name: "CLEP Information Systems",
          issuer: "College Board",
          status: "Could be added",
          course: "CIS 101",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (CIS 101).",
        },
        {
          name: "CLEP Precalculus",
          issuer: "College Board",
          status: "Could be added",
          course: "MATH 155",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 155).",
        },
        {
          name: "CLEP Trigonometry",
          issuer: "College Board",
          status: "Could be added",
          course: "MATH 140",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 140).",
        },
        {
          name: "College Algebra",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "MATH 114",
          units: "4",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 114).",
        },
        {
          name: "CompTIA Network+",
          issuer: "CompTIA",
          status: "Could be added",
          course: "CIS 101, CIS 170A",
          units: "3",
          rec: "Statewide recommendation, CPL-AI course match",
          why: "Another college already gives credit for this credential (27 colleges, 3 units at the median). Statewide recommendation and a CPL-AI course match; Cerritos College teaches CIS 101, CIS 170A.",
        },
        {
          name: "Elementary Japanese 1",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "JAPN 101, JAPN 102",
          units: "5",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (JAPN 101, JAPN 102).",
        },
        {
          name: "Elementary Spanish 2",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "SPAN 101, SPAN 102",
          units: "5",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (SPAN 101, SPAN 102).",
        },
        {
          name: "Introduction to Computer Information Systems",
          issuer: "Cajon High School",
          status: "Could be added",
          course: "CIS 101",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (CIS 101).",
        },
        {
          name: "Introduction to Philosophy",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "PHIL 100",
          units: "3",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (PHIL 100).",
        },
        {
          name: "Intuit QuickBooks Online Certified User",
          issuer: "Intuit",
          status: "Could be added",
          course: "ACCT 60",
          units: "3",
          rec: "CPL-AI course match",
          why: "Another college already gives credit for this credential (4 colleges, 3 units at the median). CPL-AI course match; Cerritos College teaches ACCT 60.",
        },
        {
          name: "Plant Propagation",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "ENGR 112, FREN 101, FREN 102, FREN 201",
          units: "5",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (ENGR 112, FREN 101, FREN 102, FREN 201).",
        },
        {
          name: "Teaching Beginning Piano",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "MUS 152",
          units: "2",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MUS 152).",
        },
        {
          name: "Trigonometry",
          issuer: "California Community Colleges",
          status: "Could be added",
          course: "MATH 140",
          units: "3.5",
          why: "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches (MATH 140).",
        },
      ],
      vm = dt.filter((e) => e.name.indexOf(", Period ") >= 0).map((e) => e.name),
      Dr = (e) => {
        let t = parseFloat(e);
        return isNaN(t) ? 0 : t;
      },
      Rc = (e) => {
        if (!e || /not on file/i.test(e)) return "Units not on file";
        let t = Dr(e);
        return t + (t === 1 ? " unit" : " units");
      },
      wp = dt
        .filter((e) => e.status === "Earns credit here")
        .slice()
        .sort((e, t) => {
          let n = Dr(t.units) - Dr(e.units);
          return n !== 0 ? n : e.name < t.name ? -1 : e.name > t.name ? 1 : 0;
        }),
      Pp = (e) =>
        e
          .replace(/\s+and\s+\d+\s+more/i, "")
          .split(",")
          .map((t) => t.trim())
          .filter((t) => t),
      Gn = (e) =>
        e.reduce((t, n) => {
          let r = Ie[n],
            i = r ? parseFloat(r.u) : NaN;
          return t + (!isNaN(i) && /unit/i.test(r.u) ? i : 0);
        }, 0),
      ap = (e) => {
        let t = {},
          n = 0;
        return (
          e.forEach((r) => {
            let i = Pp(r.course);
            if (!i.length) {
              n += Dr(r.units);
              return;
            }
            i.forEach((o) => {
              if (t[o]) return;
              t[o] = !0;
              let s = Ie[o],
                l = s ? parseFloat(s.u) : NaN;
              !isNaN(l) && /unit/i.test(s.u) && (n += l);
            });
          }),
          n
        );
      },
      Am = (e) => {
        let t = e.name;
        return t.indexOf("Ironworker Apprenticeship") === 0
          ? "apprenticeship"
          : t.indexOf("Ironworker Architectural") === 0 || t.indexOf("Architectural and Ornamental") >= 0
            ? "arch"
            : t.indexOf("Ironworker Structural Steel") === 0
              ? "steel"
              : t === "Foreman Training" || t.indexOf("Metal Building Erection") === 0
                ? "foreman"
                : t.indexOf("Ironworker Welding") === 0
                  ? "weld"
                  : t.indexOf("Pre-Apprenticeship") >= 0
                    ? "preapp"
                    : "other";
      },
      bm = {
        apprenticeship: "Ironworker apprenticeship (all periods)",
        arch: "Ironworker architectural and ornamental",
        steel: "Ironworker structural steel",
        foreman: "Foreman training and metal building erection",
        weld: "Ironworker welding",
        preapp: "Construction Trades Pre-Apprenticeship",
        other: "Other credentials",
      },
      sp = "Cerritos College",
      Cm = (e) => {
        let t = [],
          n = /\(([A-Z][A-Z0-9&+]{1,7})\)/g,
          r;
        for (; (r = n.exec(e || "")) !== null;) t.push(r[1]);
        return t;
      },
      Lr = (e) => {
        let t = e.replace(/\s+/g, " ").replace(/^[\s\-—,]+|[\s\-—,]+$/g, "");
        return (
          t &&
          t
            .split(" ")
            .map((n) =>
              /^[A-Z0-9][A-Z0-9+&/-]{1,}$/.test(n) || /^[A-Z]\+$/.test(n)
                ? n
                : n.slice(0, 1).toUpperCase() + n.slice(1),
            )
            .join(" ")
        );
      },
      wc = (e) =>
        /ology$/i.test(e) && !/(technology|methodology|ecology|terminology)$/i.test(e)
          ? e.replace(/ology$/i, "ologist")
          : /^welding$/i.test(e)
            ? "Welder"
            : e,
      Sm = (e, t, n) => {
        let r = {};
        (n || []).forEach((u) => {
          r[u] = !0;
        });
        let i = e || "",
          o = t || "",
          s = /American Council on Education|\bACE\b|Joint Services Transcript|\bJST\b/i.test(o),
          l =
            (n.length === 1 && n[0] === "Military") ||
            (s &&
              !r["Industry Certification"] &&
              !r["Standardized Assessment"] &&
              !/apprenticeship|certification|license|certified/i.test(i)),
          c = [],
          h = /\(([A-Z][A-Z0-9+]{1,7})\)/g,
          v;
        for (; (v = h.exec(i)) !== null;) c.push(v[1]);
        if (l) {
          if (/basic military training|joint services transcript|\bJST\b/i.test(i))
            return { label: "Veteran", awkward: !1, why: "military training or transcript" };
          let u = i.replace(/^Army MOS\s+\S+\s*[—–-]\s*/, "").replace(/\s*\([^)]*\)\s*/g, " ");
          if (
            ((u = u
              .replace(/\s+(Basic|Academy|Course|Training|Certificate|Certification)$/i, "")
              .replace(/\s+/g, " ")
              .replace(/^[\s\-—]+|[\s\-—]+$/g, "")),
            u && !/^basic military/i.test(u))
          ) {
            let p = u.split(" ").length > 4;
            return { label: Lr(u), awkward: p, why: "military role from the title" + (p ? " (long)" : "") };
          }
          return { label: "Veteran", awkward: !1, why: "military, no role in the title" };
        }
        if (/pre-?apprenticeship/i.test(i))
          return { label: "Pre-apprenticeship graduate", awkward: !1, why: "derived from the credential title" };
        if (/\bapprenticeship\b|\bapprentice\b/i.test(i)) {
          let u = i.split(/\bapprenticeship\b/i)[0];
          if (
            (Cm(o)
              .sort((p, C) => C.length - p.length)
              .forEach((p) => {
                u = u.replace(new RegExp("^" + p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s+", "i"), "");
              }),
            (u = u
              .replace(/^\s*(the)\s+/i, "")
              .replace(/\s+/g, " ")
              .replace(/^[\s\-—,]+|[\s\-—,]+$/g, "")),
            !u)
          )
            return { label: "Apprentice", awkward: !0, why: "apprenticeship title had no trade word" };
          if (/\band\b/i.test(u) || u.split(" ").length >= 4) {
            let p = u.split(/\band\b/i).pop() || "";
            p = p.replace(/^\s+|\s+$/g, "");
            let C = p.split(" ");
            return (
              C.length > 1 && /(er|or|man|woman|ist|ian|tech)$/i.test(C[C.length - 1]) && (p = C[C.length - 1]),
              { label: Lr(wc(p)), awkward: !0, why: "compound apprenticeship title; used the last trade (" + u + ")" }
            );
          }
          return { label: Lr(wc(u)), awkward: !1, why: "trade name from the apprenticeship title" };
        }
        if (/^CLEP\b/i.test(i) || (o.indexOf("College Board") >= 0 && r["Standardized Assessment"]))
          return { label: "CLEP exam taker", awkward: !0, why: "exam product, no occupation name" };
        let A = c[0] || "",
          y = i.replace(/\s*[—–]\s*(Year|Period|Level|Journeyperson|Module)\b.*$/i, "");
        if (
          ((y = y.replace(/\s*\([^)]*\)\s*/g, " ")),
          (y = y.replace(/^\s*(certified|licensed)\s+/i, "")),
          (y = y.replace(/^(California|National|State of California)\s+/, "")),
          (y = y.replace(/\s+(certificate|certification|license|licensure|diploma|credential|training)\s*$/i, "")),
          (y = y.replace(/\s+(level\s+)?(\d+[A-Z]?|I{1,3}|IV|V|1A|1B)\s*$/i, "")),
          (y = y.replace(/\s+/g, " ").replace(/^[\s\-—,]+|[\s\-—,]+$/g, "")),
          A && { CNA: !0, EMT: !0, LVN: !0, RN: !0, CDL: !0, CCNA: !0, CCNP: !0 }[A])
        )
          return { label: A, awkward: !1, why: "familiar acronym from the title" };
        let b = i.match(/^(EMT|CNA|LVN|RN|CDL|CCNA)\b/i);
        if (b) return { label: b[1].toUpperCase(), awkward: !1, why: "acronym title" };
        if (
          (/welding|welder|\bSMAW\b|\bGMAW\b|\bGTAW\b|\bFCAW\b/i.test(i) ||
            /American Welding Society|\bAWS\b/i.test(o)) &&
          !/apprenticeship/i.test(i)
        )
          return { label: "Welder", awkward: !1, why: "welding certification or process" };
        let k = o.split("(")[0].replace(/^\s+|\s+$/g, "");
        if (k && i.toLowerCase().indexOf(k.toLowerCase()) === 0) {
          let u = i.slice(k.length).replace(/^[\s\-—]+/, "");
          if (u && (/[+]|Specialist|Office/.test(u) || u.split(" ").length <= 3))
            return { label: Lr(i) + " holder", awkward: !0, why: "branded certification; used '[title] holder'" };
        }
        if (/\bPOST\b/.test(i) && /academy|basic/i.test(i))
          return {
            label: "POST academy graduate",
            awkward: !0,
            why: "POST academy has no occupation word in the title",
          };
        if (!y)
          return A
            ? { label: A, awkward: !0, why: "only an acronym left" }
            : { label: "Credential holder", awkward: !0, why: "could not derive a public-facing word" };
        let L = wc(y);
        if ((!n.length || (n.length === 1 && n[0] === "Credit By Exam")) && /California Community Colleges/.test(o))
          return { label: Lr(L), awkward: !0, why: "course-shaped credit-by-exam title" };
        let f = L.split(" ").length > 4;
        return { label: Lr(L), awkward: f, why: "cleaned credential title" + (f ? " (long)" : "") };
      },
      lp = (e) =>
        e
          ? e === X || e.indexOf("International Association of Bridge") === 0
            ? "Ironworkers (IW)"
            : e.indexOf("Local 416") >= 0
              ? "Local 416"
              : e === "California Community Colleges"
                ? "CCC"
                : e.indexOf("(ASE)") >= 0
                  ? "ASE"
                  : e
          : "",
      wm = (() => {
        let e = {};
        wp.forEach((r) => {
          let i = Am(r);
          (e[i] || (e[i] = [])).push(r);
        });
        let t = Math.max(Gn(An), Gn(Vn)),
          n = (r, i) => (r === "apprenticeship" ? t : r === "preapp" ? 0 : ap(i));
        return Object.keys(e)
          .map((r) => {
            let i = e[r].slice().sort((l, c) => {
                let h = Dr(c.units) - Dr(l.units);
                return h !== 0 ? h : l.name < c.name ? -1 : l.name > c.name ? 1 : 0;
              }),
              o = [];
            i.forEach((l) => {
              o.indexOf(l.issuer) < 0 && o.push(l.issuer);
            });
            let s = "";
            if (r === "apprenticeship") s = "up to " + t + " units";
            else if (r === "preapp") {
              let l = Ht.reduce((c, h) => {
                let v = Ie[h],
                  A = v ? parseFloat(v.u) : NaN;
                return c + (!isNaN(A) && /hour/i.test(v.u) ? A : 0);
              }, 0);
              s = l ? "Units not on file \xB7 " + l + " hours" : "Units not on file";
            } else s = Rc(String(ap(i)));
            return { id: r, name: bm[r] || i[0].name, unitLabel: s, issuer: o.length === 1 ? o[0] : "", members: i };
          })
          .sort((r, i) => {
            let o = n(i.id, i.members) - n(r.id, r.members);
            return o !== 0 ? o : r.name < i.name ? -1 : r.name > i.name ? 1 : 0;
          });
      })(),
      Pt = [
        {
          id: "as",
          title: "Apprenticeship: Field Ironworkers",
          award: "A.S. Degree",
          total: "34 to 38 units",
          courses: 24,
          here: 24,
          adopt: 3,
          consider: 0,
          record: "Confirmed",
          kind: "degree",
          cn: "42158",
          step: "associate",
        },
        {
          id: "reinf",
          title: "Apprenticeship: Field Ironworkers Reinforcing",
          award: "Certificate of Achievement, 30 to 60 units",
          total: "34 units",
          courses: 16,
          here: 16,
          adopt: 2,
          consider: 0,
          record: "Beta draft",
          kind: "cert",
          cn: "36002",
          step: "certificates",
        },
        {
          id: "struct",
          title: "Apprenticeship: Field Ironworkers Structural",
          award: "Certificate of Achievement, 30 to 60 units",
          total: "38 units",
          courses: 16,
          here: 16,
          adopt: 2,
          consider: 0,
          record: "Beta draft",
          kind: "cert",
          cn: "36003",
          step: "certificates",
        },
        {
          id: "bs",
          title: "Field Ironworker Supervisor",
          award: "Course map, Bachelor of Science",
          total: "120 units",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "Course map",
          kind: "map",
          cn: "",
          step: "bachelor",
        },
        {
          id: "ladder",
          title: "Field Ironworkers, high school to career",
          award: "Course map",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "Course map",
          kind: "map",
          cn: "",
          step: "start",
        },
        {
          id: "preapp",
          title: "Pre-Apprenticeship",
          award: "Noncredit program",
          total: "188 hours",
          courses: 4,
          here: 4,
          adopt: 0,
          consider: 0,
          record: "Beta draft",
          kind: "noncredit",
          cn: "24102",
          step: "start",
        },
      ],
      Pm = () => {
        let t = Pt.filter((o) => o.kind === "cert" && o.step === "certificates")
          .map((o) => {
            let s = String(o.total || "").match(/([0-9]+(?:\.[0-9]+)?)/);
            return s ? Number(s[1]) : NaN;
          })
          .filter((o) => !isNaN(o));
        if (!t.length) return "College Certificate";
        let n = Math.min.apply(null, t),
          r = Math.max.apply(null, t),
          i = (o) => (o === Math.floor(o), String(o));
        return n === r
          ? "College Certificate (" + i(n) + " units)"
          : "College Certificate (" + i(n) + "-" + i(r) + " units)";
      },
      kp = Pm(),
      Wr = [
        {
          id: "adult-nlma-welding-metal-fabrication",
          title: "Welding / Metal Fabrication",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certified Welder Licensing Exam eligibility (two classes typically needed)",
          cip: "48.0508",
          cipTitle: "Welding Technology/Welder",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-abc-cosmetology",
          title: "Cosmetology",
          award: "ABC Adult",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "ABC Adult",
          schoolFull: "ABC Adult School (ABCAS)",
          cip: "12.0401",
          cipTitle: "Cosmetology/Cosmetologist, General",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-abc-dental-assistant",
          title: "Dental Assistant",
          award: "ABC Adult",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "ABC Adult",
          schoolFull: "ABC Adult School (ABCAS)",
          cip: "51.0601",
          cipTitle: "Dental Assisting/Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-abc-medical-assistant",
          title: "Medical Assistant",
          award: "ABC Adult",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "ABC Adult",
          schoolFull: "ABC Adult School (ABCAS)",
          cip: "51.0801",
          cipTitle: "Medical/Clinical Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-abc-pharmacy-technician",
          title: "Pharmacy Technician",
          award: "ABC Adult",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "ABC Adult",
          schoolFull: "ABC Adult School (ABCAS)",
          cip: "51.0805",
          cipTitle: "Pharmacy Technician/Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-certified-nursing-assistant-cna",
          title: "Certified Nursing Assistant (CNA)",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          weeks: "8 weeks",
          cred: "CNA State Exam eligibility",
          cip: "51.3902",
          cipTitle: "Nursing Assistant/Aide and Patient Care Assistant/Aide",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-court-reporting-cart",
          title: "Court Reporting / CART",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "California Certified Shorthand Court Reporter (CSR) license",
          cip: "22.0303",
          cipTitle: "Court Reporting and Captioning/Court Reporter",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-dental-orthodontic-assistant",
          title: "Dental / Orthodontic Assistant",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "8-hour Infection Control + Dental Radiation Safety Certification",
          cip: "51.0601",
          cipTitle: "Dental Assisting/Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-ekg-ecg-technician",
          title: "EKG / ECG Technician",
          award: "Downey",
          total: "50 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "NCCT or NHA national certification",
          cip: "51.0902",
          cipTitle: "Electrocardiograph Technology/Technician",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-emergency-medical-technician-emt",
          title: "Emergency Medical Technician (EMT)",
          award: "Downey",
          total: "194 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "EMT certification",
          cip: "51.0904",
          cipTitle: "Emergency Medical Technology/Technician (EMT Paramedic)",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-esthetician",
          title: "Esthetician",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "California State Board licensure",
          cip: "12.0409",
          cipTitle: "Aesthetician/Esthetician and Skin Care Specialist",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-medical-assistant",
          title: "Medical Assistant",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "National & State Board Medical Assistant Certification (nationally accredited)",
          cip: "51.0801",
          cipTitle: "Medical/Clinical Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-medical-assistant-phlebotomist",
          title: "Medical Assistant Phlebotomist",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "State Phlebotomy License + Medical Assistant certification",
          cip: "51.0801",
          cipTitle: "Medical/Clinical Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-medical-biller-coder",
          title: "Medical Biller & Coder",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "National Board Medical Biller & Coder Certification (ICD-10-CM, CPT)",
          cip: "51.0713",
          cipTitle: "Medical Insurance Coding Specialist/Coder",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-downey-vocational-nursing-lvn",
          title: "Vocational Nursing (LVN)",
          award: "Downey",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Downey",
          schoolFull: "Downey Adult School",
          cred: "LVN licensure",
          cip: "51.3901",
          cipTitle: "Licensed Practical/Vocational Nurse Training",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-administrative-assistant-career-pathway",
          title: "Administrative Assistant Career Pathway",
          award: "Norwalk-La Mirada",
          total: "256 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certificate of Completion; Microsoft Certified Word Associate; Microsoft Certified Excel Associate; Microsoft Certified PowerPoint Associate (recommended)",
          cip: "52.0401",
          cipTitle: "Administrative Assistant and Secretarial Science, General",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-adobe-photoshop-cc-beginning-and-advanced",
          title: "Adobe Photoshop CC (Beginning and Advanced)",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cip: "50.0409",
          cipTitle: "Graphic Design",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-bls-community-cpr-heart-saver-cpr-aed",
          title: "BLS/Community CPR - Heart Saver CPR/AED",
          award: "Norwalk-La Mirada",
          total: "5 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "American Heart Association (AHA) CPR/AED card (valid 2 years)",
          cip: "51.0810",
          cipTitle: "Emergency Care Attendant (EMT Ambulance)",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-coronal-polishing-class",
          title: "Coronal Polishing Class",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certificate in Coronal Polishing (California Dental Board requirement)",
          cip: "51.0601",
          cipTitle: "Dental Assisting/Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-medical-assistant-administrative-clinical",
          title: "Medical Assistant: Administrative & Clinical",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "NHA National Certified Medical Assistant (CCMA) exam eligibility; Certificate of Completion",
          cip: "51.0801",
          cipTitle: "Medical/Clinical Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-medical-billing-coding",
          title: "Medical Billing & Coding",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          weeks: "36 weeks",
          cred: "NHA National Coding Exam (CCMA) eligibility",
          cip: "51.0713",
          cipTitle: "Medical Insurance Coding Specialist/Coder",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-medical-records-and-health-information-technicians-career-pathway",
          title: "Medical Records and Health Information Technicians Career Pathway",
          award: "Norwalk-La Mirada",
          total: "254 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certificate of Completion; Microsoft Certified Word Associate; Microsoft Certified Excel Associate (recommended)",
          cip: "51.0707",
          cipTitle: "Health Information/Medical Records Technology/Technician",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-microsoft-office-applications-inferred-program",
          title: "Microsoft Office Applications",
          award: "Norwalk-La Mirada",
          total: "22 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Microsoft Office Specialist (MOS) Excel Associate Certification; Microsoft Office Specialist (MOS) Excel Expert Certification; Microsoft Office Specialist (MOS) PowerPoint Associate Certification; Microsoft Office Specialist (MOS) Word Associate Certification; Microsoft Office Specialist (MOS) Word Expert Certification",
          cip: "11.0601",
          cipTitle: "Data Entry/Microcomputer Applications, General",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-notary-class",
          title: "Notary Class",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "California Notary Public commission (upon passing State examination)",
          cip: "22.03",
          cipTitle: "Legal Support Services",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-nurse-assistant-pre-certification-cna",
          title: "Nurse Assistant Pre-Certification (CNA)",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "State of California Certified Nurse Assistant (CNA) certificate (eligibility to test)",
          cip: "51.3902",
          cipTitle: "Nursing Assistant/Aide and Patient Care Assistant/Aide",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-office-assistant-career-pathway",
          title: "Office Assistant Career Pathway",
          award: "Norwalk-La Mirada",
          total: "229 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certificate of Completion; Microsoft Certified Word Associate; Microsoft Certified Excel Associate (recommended)",
          cip: "52.0408",
          cipTitle: "General Office Occupations and Clerical Services",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-office-manager-certificate",
          title: "Office Manager Certificate",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Microsoft Office Specialist (MOS) certification (optional); Certiport certifications available (IC3, QuickBooks, Adobe)",
          cip: "52.0204",
          cipTitle: "Office Management and Supervision",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-pharmacy-technician",
          title: "Pharmacy Technician",
          award: "Norwalk-La Mirada",
          total: "880 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certificate of Completion; California State Board of Pharmacy License (eligibility); National Pharmacy Technician Certification exam eligibility",
          cip: "51.0805",
          cipTitle: "Pharmacy Technician/Assistant",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-phlebotomy-technician",
          title: "Phlebotomy Technician",
          award: "Norwalk-La Mirada",
          total: "112 hours",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "CPR certification; National phlebotomy exam (certification as entry-level phlebotomist)",
          cip: "51.1009",
          cipTitle: "Phlebotomy Technician/Phlebotomist",
          provider: "Adult school, in-house",
        },
        {
          id: "adult-nlma-preschool-childcare-professions-certificate-program",
          title: "Preschool/Childcare Professions Certificate Program",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "Certificate of Completion",
          cip: "19.0709",
          cipTitle: "Child Care Provider/Assistant",
        },
        {
          id: "adult-nlma-real-estate-examination-preparation-pathway",
          title: "Real Estate examination preparation pathway",
          award: "Norwalk-La Mirada",
          total: "",
          courses: null,
          here: null,
          adopt: null,
          consider: null,
          record: "",
          kind: "adult",
          cn: "",
          step: "start",
          school: "Norwalk-La Mirada",
          schoolFull: "Norwalk-La Mirada Adult School",
          cred: "California Real Estate License (eligibility; meets DRE elective requirement); California Real Estate License (eligibility; meets DRE mandatory course requirement)",
          cip: "52.1501",
          cipTitle: "Real Estate",
          provider: "Adult school, in-house",
        },
      ],
      Pc =
        "Centers of Excellence for Labor Market Research (COE), Lookup: Occupational Demand 2024\u20132029, supplied September 16, 2026",
      cp = {
        "ACCT 60": { id: "1117829", title: "Quickbooks Accounting", units: "1.5 semester units" },
        "ART 120": { id: "1052191", title: "Two-Dimensional Design", units: "3.0 semester units" },
        "ART 121": { id: "1049273", title: "Three-Dimensional Design", units: "3.0 semester units" },
        "AUTO 110": { id: "1432899", title: "Automotive Engines", units: "5.0 semester units" },
        "AUTO 111": { id: "1815728", title: "Automotive Engines", units: "4.0 semester units" },
        "AUTO 150": { id: "1432903", title: "Automotive Brakes", units: "5.0 semester units" },
        "AUTO 170": { id: "1432906", title: "Auto Air Conditioning", units: "4.0 semester units" },
        "CIS 101": {
          id: "1049412",
          title: "Introduction to Computer Information Systems",
          units: "3.0 semester units",
        },
        "CIS 170A": { id: "1673761", title: "Networking Fundamentals", units: "3.5 semester units" },
        "CIS 183": { id: "1049280", title: "Java Programming", units: "3.5 semester units" },
        "ENGR 112": { id: "1049456", title: "Engineering Graphics", units: "3.0 semester units" },
        "FREN 101": { id: "1052202", title: "Elementary French", units: "5.0 semester units" },
        "FREN 102": { id: "1052203", title: "Elementary French", units: "5.0 semester units" },
        "FREN 201": { id: "1052204", title: "Intermediate French", units: "5.0 semester units" },
        "JAPN 101": { id: "1052193", title: "Elementary Japanese", units: "5.0 semester units" },
        "JAPN 102": { id: "1052194", title: "Elementary Japanese", units: "5.0 semester units" },
        "MATH 114": { id: "1062830", title: "College Algebra", units: "4.0 semester units" },
        "MATH 140": { id: "1062831", title: "Trigonometry", units: "3.0 semester units" },
        "MATH 155": { id: "1433051", title: "Precalculus", units: "5.0 semester units" },
        "MATH 80": { id: "1086642", title: "Intermediate Algebra", units: "4.0 semester units" },
        "MUS 152": { id: "1433056", title: "The Art of Teaching Beginning Piano", units: "2.0 semester units" },
        "PHIL 100": { id: "1048921", title: "Introduction to Philosophy", units: "3.0 semester units" },
        "SPAN 101": { id: "1049316", title: "Elementary Spanish", units: "5.0 semester units" },
        "SPAN 102": { id: "1049318", title: "Elementary Spanish", units: "5.0 semester units" },
        "WELD 100": { id: "1073117", title: "Welding Fundamentals", units: "2.5 semester units" },
        "ENGL C1000": { id: "15956676", title: "Academic Reading and Writing", units: "4.0 semester units" },
        "MATH 170": { id: "1048916", title: "Analytic Geometry and Calculus I", units: "4.0 semester units" },
        "STAT C1000": { id: "15956672", title: "Introduction to Statistics", units: "4.0 semester units" },
        "ENGL C1001": { id: "15956673", title: "Critical Thinking and Writing", units: "4.0 semester units" },
      },
      km = (e) => "https://search.cvc.edu/courses/" + e,
      up = {},
      Tm =
        "Centers of Excellence projections for 2024\u20132029, Los Angeles and Orange County regions. Openings and wages are for the occupation in the region, not for Cerritos graduates only. Supervisor figures are for all first-line construction supervisors, not ironworker supervisors alone.",
      dp = {
        416: {
          id: "416",
          local: "Ironworkers Local 416",
          program:
            "International Association of Bridge, Structural, Ornamental, and Reinforcing Ironworkers Local 416 J.A.T.C.",
          occupation: "Field Reinforcing Ironworker",
          length: "48 months",
          wage: "Contact Program",
          age: "18",
          education: "High school, GED or equivalent",
          veteran: !0,
          address: "5555 Fresca Drive, La Palma, CA 90623",
          phone: "(714) 228-9744",
          website: "https://www.universityofiron.org",
          source:
            "California Division of Apprenticeship Standards, Apprenticeship Program Information, current as of November 11, 2026",
        },
        433: {
          id: "433",
          local: "Ironworkers Local 433",
          program:
            "International Association of Bridge, Structural, Ornamental, and Reinforcing Ironworkers Local 433 J.A.T.C.",
          occupation: "Field Structural Ironworker",
          length: "48 months",
          wage: "$19.50 per hour",
          age: "18",
          education: "High school, GED or equivalent",
          veteran: !0,
          address: "5555 Fresca Drive, La Palma, CA 90623",
          phone: "(714) 228-9744",
          website: "https://www.universityofiron.org",
          source:
            "California Division of Apprenticeship Standards, Apprenticeship Program Information, current as of November 30, 2026",
        },
      },
      kc = [
        {
          soc: "47-2171",
          title: "Reinforcing Iron and Rebar Workers",
          short: "Reinforcing iron and rebar workers",
          cardLine: "30 openings a year in the Los Angeles region, 10 in Orange County",
          entry: "High school diploma or equivalent",
          regions: [
            { name: "Los Angeles", openings: 30, hourly: 27, annual: 55610, growth: "\u22120.2%", jobs: 360 },
            { name: "Orange County", openings: 10, hourly: 30, annual: 62430, growth: "\u22120.1%", jobs: 170 },
          ],
          total: 40,
          caveat: "",
          programs: ["preapp", "ra", "reinf", "as"],
          sponsors: ["416"],
        },
        {
          soc: "47-2221",
          title: "Structural Iron and Steel Workers",
          short: "Structural iron and steel workers",
          cardLine: "130 openings a year in the Los Angeles region, 80 in Orange County",
          entry: "High school diploma or equivalent",
          regions: [
            { name: "Los Angeles", openings: 130, hourly: 35, annual: 72290, growth: "4.1%", jobs: 1430 },
            { name: "Orange County", openings: 80, hourly: 37, annual: 76790, growth: "3.4%", jobs: 850 },
          ],
          total: 210,
          caveat: "",
          programs: ["preapp", "sa", "struct", "as"],
          sponsors: ["433"],
        },
        {
          soc: "47-1011",
          title: "First-Line Supervisors of Construction Trades and Extraction Workers",
          short: "First-line supervisors of construction trades",
          cardLine: "1,130 openings a year in the Los Angeles region, 680 in Orange County",
          entry:
            "High school diploma or equivalent (typical entry in the COE file; this is the whole supervisor occupation, not ironworker supervisors only)",
          regions: [
            { name: "Los Angeles", openings: 1130, hourly: 43, annual: 89320, growth: "1.2%", jobs: 13820 },
            { name: "Orange County", openings: 680, hourly: 48, annual: 99320, growth: "2.8%", jobs: 8040 },
          ],
          total: 1810,
          caveat:
            "These supervisor figures are for all first-line construction supervisors, not ironworker supervisors alone. Openings or wages for ironworker supervisors as a narrower title than 47-1011 are not on file.",
          programs: ["as", "bs"],
          sponsors: ["416", "433"],
        },
      ],
      fp = (e) => ({
        code: e.short,
        act: "occ:" + e.soc,
        t: e.soc + " \xB7 " + e.cardLine,
        u: "",
        cpl: !1,
        clep: !1,
        missing: !1,
      }),
      Oi = (e) => "Source: " + e,
      Mc = [
        {
          id: "start",
          stage: "Start",
          map: "High school, adult school, ROP",
          cpl: "No CPL yet",
          title: "High school, adult school and ROP",
          what: "The earliest doors into the trade, before a learner enrolls at Cerritos. An ROP is a Regional Occupational Program, career classes for high school students and adults.",
          points: [
            {
              t: "Columbus High School's welding pathway (Downey Unified) maps to Cerritos's WELD 160 Welding and Metal Fabrication Safety (formerly WELD 60, 1 unit) and WELD 100 Welding Fundamentals (2.5 units), per the district's June 2023 board presentation.",
              s: "data",
            },
            {
              t: "Cerritos grants credit for an articulated high school, ROP or adult school course through Credit by Exam, and waives residency for it; dual enrollment (CCAP) is the other route, a Cerritos course taken while in high school (2026\u201327 catalog).",
              s: "data",
            },
            {
              t: "The student files the petition with the Educational Partnerships office within two years of finishing the high school course, and may earn up to 30 units this way (Cerritos's Credit by Examination petition).",
              s: "data",
            },
            {
              t: "Columbus High's welding pathway today runs two courses, Welding and Materials Joining I and its Capstone, with OSHA 10 General Industry and OSHA 30 Construction certifications, and names Cerritos as its partner college (Columbus High's CTE Welding page, read October 2026).",
              s: "data",
            },
            {
              t: "Cerritos credits IWAP 41.09 OSHA 30/Extension Review (1.5 units, in the Ironworker A.S.) by its own exam. San Bernardino Valley and Las Positas credit the OSHA 30 Construction card itself, and American River credits its OSHA 30 for Ironworkers course through the ironworker apprenticeship (MAP, read October 2026).",
              s: "data",
            },
            {
              t: "Columbus High is one of Downey Unified's three CCAP partner schools with Cerritos, beside Downey High and Warren High, so its students can take Cerritos courses on their own campus (Cerritos's CCAP page, read October 2026).",
              s: "data",
            },
            {
              t: "The last public list of Cerritos's high school agreements, Statewide Career Pathways' as archived in March 2016, held 57 agreements with 27 high schools and ROPs, and no welding agreement.",
              s: "data",
            },
            {
              t: "Which route Columbus High's welding pathway uses (an articulated course with Credit by Exam, or CCAP), and Cerritos's current list of agreements.",
              s: "confirm",
            },
            { t: "Norwalk-La Mirada Adult School and Southeast ROP teach welding.", s: "confirm" },
            { t: "MAP holds no high school, adult school or ROP credit for prior learning at Cerritos.", s: "data" },
          ],
        },
        {
          id: "preapp",
          stage: "Noncredit",
          map: "Pre-Apprenticeship",
          cpl: "No CPL yet",
          title: "Pre-Apprenticeship and noncredit ironworker courses",
          what: "Tuition-free noncredit courses at Cerritos that prepare a learner for the apprenticeship.",
          points: [
            {
              t: "Pre-Apprenticeship certificate (control number 24102): AED 36.02, 36.03 and 36.04 (36 hours each) and AED 80.01 Intro to Electrical Trades (80 hours), 188 hours in all.",
              s: "data",
            },
            {
              t: "The certificate admits registered apprentices only: the 2026\u201327 catalog requires acceptance by an apprenticeship program and registration with the State.",
              s: "data",
            },
            { t: "AED 36.05 Basic Welding, and OSHA 10 in AED 90.05.", s: "data" },
            {
              t: "Twenty-six noncredit courses, AED 40.01 through 41.10, mirror the credit IWAP courses one for one; all 26 are in the 2026\u201327 catalog.",
              s: "data",
            },
            {
              t: "Schedule+ lists no section of the 26 for Fall 2026 or Spring 2027, nor of the certificate's AED 36.02\u201336.04 and 80.01; AED 90.05 OSHA-10 runs both terms (read 4 October 2026).",
              s: "data",
            },
          ],
        },
        {
          id: "apprenticeship",
          stage: "Apprenticeship",
          map: "Locals 433 and 416",
          cpl: "Credit by exam",
          title: "Ironworkers Locals 433 and 416",
          what: "Paid on-the-job training with classroom instruction. This training is what Cerritos credits through CPL.",
          points: [
            {
              t: "The apprenticeship runs four years, joining related technical instruction to on-the-job training (Cerritos's Field Ironwork page).",
              s: "data",
            },
            {
              t: "Classroom hours at Cerritos: the Reinforcing track's 16 courses carry 878 contact hours (622 lecture, 256 laboratory) and the Structural track's 898 (677 and 221), per the 2026\u201327 course descriptions.",
              s: "data",
            },
            {
              t: "Fall 2026: Schedule+ lists sections of 22 IWAP courses, IWAP 40.05 Welding III through IWAP 41.08 Post-Tension III; Spring 2027 lists none yet (read 4 October 2026).",
              s: "data",
            },
            {
              t: "Local 433's joint apprenticeship committee trains at La Palma, and Local 416 in Norwalk.",
              s: "confirm",
            },
          ],
        },
        {
          id: "certificates",
          stage: kp,
          map: "Reinforcing, Structural",
          cpl: "Up to 38 units through CPL",
          title: "Reinforcing and Structural certificates",
          what: "Each certificate is one complete A.S. major option: the core plus its option's courses.",
          points: [
            { t: "Reinforcing (control number 36002), 34 units: up to 34 through CPL.", s: "data" },
            { t: "Structural (control number 36003), 38 units: up to 38 through CPL.", s: "data" },
          ],
        },
        {
          id: "associate",
          stage: "Associate degree",
          map: "A.S., Field Ironworkers",
          cpl: "Up to 38 of 34\u201338 units",
          title: "A.S., Apprenticeship: Field Ironworkers",
          what: "Control number 42158. The major is the core plus one option. From the 2026\u20132027 catalog.",
          points: [
            {
              t: "CPL at this step: up to 38 of the 34\u201338 major units, articulated at Cerritos College as credit by exam.",
              s: "data",
            },
          ],
        },
        {
          id: "bachelor",
          stage: "Bachelor's degree",
          map: "B.S., Field Ironworker Supervisor",
          cpl: "A.S. credit carries",
          title: "B.S., Field Ironworker Supervisor",
          what: "A bachelor's degree for journeyworkers moving into supervision.",
          points: [
            {
              t: "Cerritos lists it as approved, its second bachelor's degree beside Dental Hygiene (State of the College, May 2026).",
              s: "data",
            },
            {
              t: "The Chancellor's Office lists Field Ironworker Supervision among the approved bachelor's degree programs, marked coming soon.",
              s: "data",
            },
            {
              t: "Admission follows two years of prerequisite courses and a completed local general education pattern (24 units).",
              s: "data",
            },
            {
              t: "The proposed upper division: 23 courses and 60 units over years 3 and 4, IWAP 301\u2013310 and 401\u2013410 with intercultural communication and two statistics courses (regional program record, recommended June 2024).",
              s: "data",
            },
            {
              t: "Graduates of the apprenticeship can begin the B.S. in Spring 2027 (Cerritos's Field Ironwork page).",
              s: "data",
            },
            {
              t: "Whether the approved degree keeps the 2024 course list and runs online; the 2026\u201327 catalog does not list it yet.",
              s: "confirm",
            },
          ],
        },
        {
          id: "career",
          stage: "Career",
          map: "Ironworker to supervisor",
          cpl: "1,810 openings a year",
          title: "Career opportunities",
          what: "Centers of Excellence projections for 2024\u20132029, Los Angeles and Orange County regions. Openings and wages are for the occupation in the region, not for Cerritos graduates only.",
          points: [
            {
              t:
                "Reinforcing iron and rebar workers: median $27 an hour in the Los Angeles region and $30 in Orange County; 30 and 10 openings a year. Employment is projected to change little or decline slightly (about \u22120.2% and \u22120.1%) from 2024 to 2029. " +
                Oi(Pc),
              s: "data",
            },
            {
              t:
                "Structural iron and steel workers: median $35 an hour in the Los Angeles region and $37 in Orange County; 130 and 80 openings a year. Employment is projected to grow 4.1% and 3.4% from 2024 to 2029. " +
                Oi(Pc),
              s: "data",
            },
            {
              t:
                "First-line supervisors of construction trades: median $43 an hour in the Los Angeles region and $48 in Orange County; 1,130 and 680 openings a year \u2014 1,810 across both. Employment is projected to grow 1.2% and 2.8% from 2024 to 2029. " +
                Oi(Pc),
              s: "data",
            },
            {
              t:
                "The related apprenticeships are the Ironworkers Local 416 program for reinforcing and the Local 433 program for structural work, both at the training center in La Palma. " +
                Oi(dp[416].source) +
                "; " +
                Oi(dp[433].source),
              s: "data",
            },
            { t: "Internships and employers recruiting from the program: not on file.", s: "data" },
          ],
        },
      ],
      zn = (e) => {
        let t = Mc.find((n) => n.id === e);
        return t ? t.points : [];
      },
      Em = [
        ["IWAP 301", "IW Advanced Rigging / Rigging II", "2"],
        ["IWAP 302", "IW Cranes II", "3"],
        ["IWAP 303", "IW Reinforcing III", "3"],
        ["IWAP 304", "IW Detailing II (Reinforcing)", "3"],
        ["IWAP 305", "IW Detailing IV (Structural)", "3"],
        ["COMM 320", "Intercultural Communication: Contexts and Dialogue", "3"],
        ["PSYC 210", "Elementary Statistics", "4"],
        ["IWAP 306", "IW Welding IV / Seismic for Structural Steel Welding", "3"],
        ["IWAP 307", "IW Welding V / LA City Stick and Wire Preparation", "3"],
        ["IWAP 308", "IW Welding VI / TIG Welding", "3"],
        ["IWAP 309", "IW Certified Rigger", "2"],
        ["IWAP 310", "Layout Instruments for Ironworkers II", "3"],
        ["IWAP 401", "Advanced Layout and Total Station for Ironworkers IV", "2"],
        ["IWAP 402", "Ironworker Union Politics", "1"],
        ["IWAP 403", "Ironworker Collective Bargaining Agreement (CBA) Law", "1"],
        ["IWAP 404", "IW Superintendent Training", "2"],
        ["IWAP 405", "IW Advanced Blueprint Reading", "3"],
        ["IWAP 406", "Bonded Post-Tensioned Concrete II", "2"],
        ["IWAP 407", "Ironworker Fundamentals: Cost Estimation and Bidding", "2"],
        ["IWAP 408", "IW Metal Building Assembly / Certified Installer", "3"],
        ["IWAP 409", "IW Bolting Up / Structural III", "3"],
        ["IWAP 410", "IW Ornamental II", "2"],
        ["PSYCH 410", "Advanced Statistics", "4"],
      ],
      Nr = Em.map((e) => ({ code: e[0], t: e[1], u: e[2] + (e[2] === "1" ? " unit" : " units"), note: "" })),
      Im = {
        t: "Could adopt: American River College gives CPL for IWAP 40.63 and IWAP 41.07, and Cuesta College for IWAP 40.21.",
        s: "data",
      },
      Tp = [
        ["Acting", "Certificate of Achievement, 16 to 30 units", "25 units", 8, 0, 0, 0, "Beta draft", "41773", "1007"],
        ["Administration of Justice", "A.A. Degree", "33 units", 23, 0, 13, 8, "Beta draft", "14565", "2105"],
        [
          "Advanced English as a Second Language",
          "Noncredit program",
          "216 hours",
          2,
          0,
          0,
          0,
          "Beta draft",
          "35318",
          "4930",
        ],
        ["Advanced Manufacturing and Automation", "A.S. Degree", "20 units", 8, 0, 0, 0, "Beta draft", "02228", "0956"],
        [
          "Advanced Manufacturing and Automation",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "20511",
          "0956",
        ],
        ["American Sign Language", "A.A. Degree", "22 units", 7, 0, 0, 0, "Beta draft", "35454", "0850"],
        ["Anthropology", "A.A. Degree", "18 units", 9, 0, 3, 0, "Beta draft", "02260", "2202"],
        ["Anthropology", "A.A- T Degree", "18 to 20 units", 16, 0, 5, 0, "Beta draft", "02260", "2202"],
        [
          "Applied Photography",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          14,
          0,
          6,
          0,
          "Beta draft",
          "41062",
          "1012",
        ],
        [
          "Architectural Computer-Aided Drafting and Design",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "37881",
          "0201",
        ],
        [
          "Architectural Drafting and Design",
          "Certificate of Achievement, 8 to 16 units",
          "14 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "37887",
          "0201",
        ],
        [
          "Architectural Practice",
          "Certificate of Achievement, 16 to 30 units",
          "16 to 17 units",
          7,
          0,
          1,
          0,
          "Beta draft",
          "37865",
          "0201",
        ],
        ["Architectural Studies", "A.A. Degree", "18 to 20 units", 12, 0, 4, 0, "Beta draft", "09896", "0201"],
        ["Architectural Technology", "A.A. Degree", "34 units", 12, 0, 2, 0, "Confirmed", "02201", "0201"],
        [
          "Architectural Technology",
          "Certificate of Achievement, 30 to 60 units",
          "34 units",
          12,
          0,
          2,
          0,
          "Beta draft",
          "20467",
          "0201",
        ],
        ["Art and Design: Ceramics", "A.A. Degree", "21 units", 8, 0, 3, 0, "Beta draft", "09933", "1002"],
        ["Art and Design: Drawing and Painting", "A.A. Degree", "24 units", 9, 0, 6, 0, "Beta draft", "09936", "1002"],
        ["Art and Design: Graphic Design", "A.A. Degree", "33 units", 13, 0, 3, 0, "Beta draft", "09937", "1030"],
        ["Art and Design: Printmaking", "A.A. Degree", "24 units", 10, 0, 3, 0, "Beta draft", "09938", "1002"],
        ["Art History", "A.A- T Degree", "21 units", 27, 0, 4, 0, "Confirmed", "31608", "1001"],
        [
          "Asian American and Asian Studies",
          "Certificate of Achievement, 16 to 30 units",
          "18 to 24 units",
          25,
          0,
          8,
          0,
          "Beta draft",
          "44802",
          "2203",
        ],
        [
          "Athletic Coaching",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          28,
          0,
          3,
          0,
          "Beta draft",
          "46581",
          "0835",
        ],
        [
          "Automotive Collision Repair: General Automotive Collision Repair",
          "Certificate of Achievement, 16 to 30 units",
          "18.5 units",
          6,
          0,
          1,
          0,
          "Beta draft",
          "20502",
          "0949",
        ],
        [
          "Automotive Collision Repair: Automotive Damage Appraisal and Management",
          "Certificate of Achievement, 16 to 30 units",
          "18.5 units",
          9,
          0,
          3,
          0,
          "Beta draft",
          "32550",
          "0949",
        ],
        [
          "Automotive Collision Repair: Automotive Multi-Coat and Custom Paint",
          "Certificate of Achievement, 16 to 30 units",
          "23.5 units",
          8,
          0,
          1,
          0,
          "Beta draft",
          "43123",
          "0949",
        ],
        [
          "Automotive Collision Repair: Automotive Refinishing",
          "Certificate of Achievement, 16 to 30 units",
          "18.5 units",
          6,
          0,
          1,
          0,
          "Beta draft",
          "32411",
          "0949",
        ],
        [
          "Automotive Collision Repair: General Automotive Collision Repair",
          "A.S. Degree",
          "18.5 units",
          6,
          0,
          1,
          0,
          "Beta draft",
          "02225",
          "0949",
        ],
        [
          "Automotive Collision Repair: Structural Damage",
          "Certificate of Achievement, 16 to 30 units",
          "23 units",
          6,
          0,
          1,
          0,
          "Beta draft",
          "42444",
          "0949",
        ],
        [
          "Automotive Technology: Alternative Fuels Service Technician",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          4,
          0,
          0,
          0,
          "Beta draft",
          "19670",
          "0948",
        ],
        [
          "Automotive Technology: Alternative Fuels Service Technician",
          "A.S. Degree",
          "20 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "36103",
          "0948",
        ],
        [
          "Automotive Technology: Engine Performance & Electrical Diagnosis",
          "A.S. Degree",
          "18 units",
          4,
          0,
          0,
          0,
          "Beta draft",
          "09920",
          "0948",
        ],
        [
          "Automotive Technology: Engine Performance & Electrical Diagnosis",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          4,
          0,
          0,
          0,
          "Beta draft",
          "20500",
          "0948",
        ],
        [
          "Automotive Technology: Fleet Technician",
          "Certificate of Achievement, 16 to 30 units",
          "17 units",
          5,
          0,
          2,
          0,
          "Beta draft",
          "41077",
          "0948",
        ],
        [
          "Automotive Technology: Ford Advanced",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          4,
          0,
          0,
          0,
          "Beta draft",
          "41070",
          "0948",
        ],
        [
          "Automotive Technology: Ford Essentials",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          4,
          0,
          1,
          0,
          "Beta draft",
          "41067",
          "0948",
        ],
        [
          "Automotive Technology: General Motors Advanced",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          7,
          0,
          5,
          0,
          "Beta draft",
          "39798",
          "0948",
        ],
        [
          "Automotive Technology: General Motors Automotive Service Educational Program (GM ASEP)",
          "A.S. Degree",
          "51 units",
          14,
          0,
          12,
          0,
          "Beta draft",
          "42443",
          "0948",
        ],
        [
          "Automotive Technology: General Motors Essentials",
          "Certificate of Achievement, 16 to 30 units",
          "27 units",
          8,
          0,
          7,
          0,
          "Beta draft",
          "39797",
          "0948",
        ],
        [
          "Automotive Technology: General Technician",
          "A.S. Degree",
          "42 to 43 units",
          10,
          0,
          6,
          1,
          "Beta draft",
          "02224",
          "0948",
        ],
        [
          "Automotive Technology: General Technician",
          "Certificate of Achievement, 30 to 60 units",
          "42 to 43 units",
          10,
          0,
          6,
          1,
          "Beta draft",
          "20501",
          "0948",
        ],
        [
          "Automotive Technology: Manufacture Specialty",
          "A.S. Degree",
          "40 units",
          7,
          0,
          1,
          0,
          "Beta draft",
          "09922",
          "0948",
        ],
        [
          "Automotive Technology: Manufacture Specialty",
          "Certificate of Achievement, 30 to 60 units",
          "40 units",
          7,
          0,
          1,
          0,
          "Beta draft",
          "18958",
          "0948",
        ],
        ["Automotive Tools and Equipment", "Noncredit program", "180 hours", 2, 0, 0, 0, "Beta draft", "37787", "0949"],
        ["Biology", "A.A. Degree", "28 units", 7, 0, 5, 0, "Confirmed", "02203", "0401"],
        ["Biology", "A.S. T Degree", "32 units", 8, 0, 7, 0, "Beta draft", "02203", "0401"],
        ["Biotechnology", "A.S. Degree", "40 units", 10, 0, 5, 0, "Beta draft", "42689", "0430"],
        [
          "Biotechnology I: Basic Wet Lab Skills",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          5,
          0,
          2,
          0,
          "Beta draft",
          "42699",
          "0430",
        ],
        [
          "Biotechnology II: Biomanufacturing",
          "Certificate of Achievement, 16 to 30 units",
          "17 units",
          4,
          0,
          2,
          0,
          "Beta draft",
          "42690",
          "0430",
        ],
        ["Black/Africana Studies", "A.A. Degree", "18 units", 17, 0, 0, 0, "Beta draft", "40736", "2201"],
        [
          "Black/Africana Studies",
          "Certificate of Achievement, 16 to 30 units",
          "16 to 16.5 units",
          19,
          0,
          2,
          0,
          "Beta draft",
          "43136",
          "2203",
        ],
        [
          "Black/Africana Studies: Social Change and Social Justice",
          "Certificate of Achievement, 16 to 30 units",
          "16 to 16.5 units",
          17,
          0,
          2,
          0,
          "Beta draft",
          "45910",
          "2003",
        ],
        ["Botany", "A.A. Degree", "32 units", 8, 0, 5, 0, "Beta draft", "02204", "0402"],
        ["Business Administration", "A.A. Degree", "24 units", 15, 0, 5, 0, "Beta draft", "11393", "0505"],
        [
          "Business Administration",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          15,
          0,
          5,
          0,
          "Beta draft",
          "20469",
          "0505",
        ],
        ["Business Administration - Plan A", "A.A. Degree", "18.5 units", 7, 0, 6, 1, "Beta draft", "02206", "0505"],
        [
          "Business Administration 2.0",
          "A.S. T Degree",
          "27 to 27.5 units",
          14,
          0,
          13,
          0,
          "Beta draft",
          "41822",
          "0505",
        ],
        [
          "Business Administration: Business Essentials",
          "Certificate of Achievement, 8 to 16 units",
          "12 to 12.5 units",
          14,
          0,
          5,
          1,
          "Beta draft",
          "35025",
          "0506",
        ],
        [
          "Business Administration: Business Management",
          "A.A. Degree",
          "24 units",
          15,
          0,
          5,
          0,
          "Beta draft",
          "02208",
          "0506",
        ],
        [
          "Business Administration: Business Management",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          15,
          0,
          5,
          0,
          "Beta draft",
          "20470",
          "0506",
        ],
        [
          "Business Administration: Business Marketing",
          "A.A. Degree",
          "24 units",
          13,
          0,
          4,
          0,
          "Beta draft",
          "02210",
          "0509",
        ],
        [
          "Business Administration: Business Marketing",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          13,
          0,
          4,
          0,
          "Beta draft",
          "20477",
          "0509",
        ],
        [
          "Business Administration: Entrepreneurship and Innovation",
          "A.A. Degree",
          "24 units",
          16,
          0,
          7,
          0,
          "Beta draft",
          "11398",
          "0506",
        ],
        [
          "Business Administration: Entrepreneurship and Innovation",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          16,
          0,
          7,
          0,
          "Beta draft",
          "20473",
          "0506",
        ],
        [
          "Business Administration: International Business",
          "A.A. Degree",
          "24 units",
          15,
          0,
          4,
          0,
          "Beta draft",
          "15478",
          "0508",
        ],
        [
          "Business Administration: International Business",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          15,
          0,
          5,
          0,
          "Beta draft",
          "20476",
          "0508",
        ],
        [
          "Business Administration: Retail Management",
          "A.A. Degree",
          "24 units",
          16,
          0,
          3,
          0,
          "Beta draft",
          "12731",
          "0506",
        ],
        [
          "Business Administration: Retail Management",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          16,
          0,
          3,
          0,
          "Beta draft",
          "20475",
          "0506",
        ],
        [
          "Business Communications Office Technology: General Office",
          "A.A. Degree",
          "25 to 26.5 units",
          11,
          0,
          5,
          0,
          "Beta draft",
          "09950",
          "0514",
        ],
        [
          "Business Communications Office Technology: General Office",
          "Certificate of Achievement, 16 to 30 units",
          "26 to 27.5 units",
          12,
          0,
          5,
          0,
          "Beta draft",
          "19411",
          "0514",
        ],
        [
          "Business Communications Office Technology: Legal Secretary",
          "A.A. Degree",
          "36 to 37.5 units",
          15,
          0,
          6,
          0,
          "Beta draft",
          "09910",
          "0514",
        ],
        [
          "Business Communications Office Technology: Legal Secretary",
          "Certificate of Achievement, 30 to 60 units",
          "37 to 38.5 units",
          16,
          0,
          6,
          0,
          "Beta draft",
          "20484",
          "0514",
        ],
        [
          "Business Communications Office Technology: Secretary/Administrative Assistant",
          "A.A. Degree",
          "30 to 31.5 units",
          14,
          0,
          6,
          0,
          "Confirmed",
          "02213",
          "0514",
        ],
        [
          "Business Communications Office Technology: Secretary/Administrative Assistant",
          "Certificate of Achievement, 30 to 60 units",
          "31 to 32.5 units",
          15,
          0,
          6,
          0,
          "Beta draft",
          "20482",
          "0514",
        ],
        [
          "California Real Estate",
          "Certificate of Achievement, 16 to 30 units",
          "24 to 25.5 units",
          13,
          0,
          8,
          0,
          "Beta draft",
          "20480",
          "0511",
        ],
        [
          "Certified Wellness Coach",
          "Certificate of Achievement, 30 to 60 units",
          "27 units",
          10,
          0,
          1,
          0,
          "Beta draft",
          "46288",
          "2104",
        ],
        [
          "Chemical Technology - Polymer",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          5,
          0,
          3,
          0,
          "Beta draft",
          "44302",
          "0954",
        ],
        ["Chemistry", "A.S. T Degree", "36 units", 8, 0, 6, 0, "Beta draft", "35685", "1905"],
        ["Chicano Studies", "A.A. Degree", "28 to 31 units", 35, 0, 10, 2, "Beta draft", "02261", "2203"],
        [
          "Chicano Studies",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          8,
          0,
          2,
          2,
          "Beta draft",
          "42091",
          "2203",
        ],
        [
          "Child Development Core",
          "Certificate of Achievement, 8 to 16 units",
          "12 units",
          4,
          0,
          3,
          0,
          "Beta draft",
          "38531",
          "1305",
        ],
        [
          "Child Development Core Plus",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          12,
          0,
          4,
          0,
          "Beta draft",
          "38534",
          "1305",
        ],
        ["Child Development/Early Childhood", "A.A. Degree", "", 16, 0, 4, 0, "Beta draft", "02257", "1305"],
        [
          "Child Development/Early Childhood",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          15,
          0,
          4,
          0,
          "Beta draft",
          "20516",
          "1305",
        ],
        ["Child Development/Preschool Director", "A.A. Degree", "39 units", 19, 0, 4, 0, "Beta draft", "09945", "1305"],
        [
          "Child Development/Preschool Director",
          "Certificate of Achievement, 30 to 60 units",
          "39 units",
          19,
          0,
          4,
          0,
          "Beta draft",
          "20518",
          "1305",
        ],
        ["Chinese", "A.A. Degree", "21 to 23 units", 6, 0, 2, 0, "Beta draft", "35741", "1107"],
        [
          "Client-Side Web Page Development",
          "Certificate of Achievement, 16 to 30 units",
          "17 units",
          8,
          0,
          4,
          0,
          "Beta draft",
          "35298",
          "0709",
        ],
        ["College Readiness", "Noncredit program", "306 hours", 4, 0, 0, 0, "Beta draft", "36189", "4930"],
        ["Communication Studies", "A.A. Degree", "18 units", 16, 0, 4, 0, "Beta draft", "02249", "1506"],
        [
          "Communication Studies",
          "Certificate of Achievement, 8 to 16 units",
          "12 units",
          16,
          0,
          4,
          0,
          "Beta draft",
          "31111",
          "1506",
        ],
        ["Communication Studies 2.0", "A.A- T Degree", "18 units", 20, 0, 8, 0, "Beta draft", "43486", "1506"],
        [
          "Community Health Worker",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          9,
          1,
          4,
          0,
          "Confirmed",
          "41982",
          "1261",
        ],
        ["Composite Inspection", "A.S. Degree", "21.5 units", 6, 0, 0, 0, "Beta draft", "09925", "0954"],
        [
          "Composite Inspection",
          "Certificate of Achievement, 16 to 30 units",
          "17 to 18.5 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "20509",
          "0954",
        ],
        ["Composite Tool Design", "A.S. Degree", "22 units", 8, 0, 0, 0, "Beta draft", "09926", "0954"],
        [
          "Composite Tool Design",
          "Certificate of Achievement, 16 to 30 units",
          "22 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "20507",
          "0954",
        ],
        ["Composites Manufacturing", "A.S. Degree", "21 to 22.5 units", 8, 0, 0, 0, "Beta draft", "02227", "0954"],
        [
          "Composites Manufacturing",
          "Certificate of Achievement, 16 to 30 units",
          "17 to 19.5 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "20510",
          "0954",
        ],
        [
          "Computer and Information Sciences: Programmer",
          "Certificate of Achievement, 30 to 60 units",
          "37.5 to 38 units",
          19,
          0,
          9,
          0,
          "Beta draft",
          "20491",
          "0707",
        ],
        [
          "Computer and Information Sciences: Cloud Computing",
          "Certificate of Achievement, 16 to 30 units",
          "17.5 units",
          9,
          0,
          5,
          2,
          "Beta draft",
          "38911",
          "0707",
        ],
        [
          "Computer and Information Sciences: Computer Science",
          "A.S. Degree",
          "19 units",
          5,
          0,
          4,
          0,
          "Beta draft",
          "02215",
          "0706",
        ],
        [
          "Computer and Information Sciences: IT Support Specialist",
          "A.S. Degree",
          "41.5 to 42 units",
          30,
          0,
          11,
          4,
          "Beta draft",
          "09912",
          "0702",
        ],
        [
          "Computer and Information Sciences: IT Support Specialist",
          "Certificate of Achievement, 16 to 30 units",
          "17.5 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "20488",
          "0702",
        ],
        [
          "Computer and Information Sciences: Programmer",
          "A.S. Degree",
          "37.5 to 38 units",
          19,
          0,
          9,
          0,
          "Beta draft",
          "02217",
          "0707",
        ],
        [
          "Computer Information Sciences: Applied Artificial Intelligence",
          "Certificate of Achievement, 16 to 30 units",
          "17 to 17.5 units",
          6,
          0,
          1,
          1,
          "Beta draft",
          "46514",
          "0799",
        ],
        ["Computer Science", "A.S. T Degree", "29 units", 8, 0, 8, 0, "Beta draft", "32689", "0706"],
        ["Cosmetology", "A.S. Degree", "41 units", 25, 0, 1, 0, "Beta draft", "02268", "3007"],
        [
          "Cosmetology",
          "Certificate of Achievement, 30 to 60 units",
          "41 units",
          25,
          0,
          1,
          0,
          "Beta draft",
          "20534",
          "3007",
        ],
        [
          "Courses in English as a Second Language",
          "Noncredit program",
          "540 hours",
          5,
          0,
          2,
          0,
          "Beta draft",
          "24046",
          "4930",
        ],
        [
          "Courses in GED Test Preparation in Spanish",
          "Noncredit program",
          "216 hours",
          2,
          0,
          0,
          0,
          "Confirmed",
          "24026",
          "4930",
        ],
        [
          "Creative Writer's Studio",
          "Certificate of Achievement, 16 to 30 units",
          "19 to 20 units",
          24,
          0,
          3,
          0,
          "Beta draft",
          "37223",
          "1507",
        ],
        [
          "Culinary Arts Management",
          "Certificate of Achievement, 30 to 60 units",
          "40 units",
          9,
          0,
          4,
          0,
          "Beta draft",
          "35193",
          "1306",
        ],
        ["Culinary Arts Management", "A.S. Degree", "40 units", 9, 0, 4, 0, "Beta draft", "35220", "1307"],
        [
          "Culinary Arts: Professional Baking and Pastry",
          "A.S. Degree",
          "22 units",
          6,
          0,
          3,
          0,
          "Beta draft",
          "09948",
          "1306",
        ],
        [
          "Culinary Arts: Professional Baking and Pastry",
          "Certificate of Achievement, 16 to 30 units",
          "22 units",
          6,
          0,
          3,
          0,
          "Beta draft",
          "20521",
          "1306",
        ],
        ["Culinary Arts: Professional Cooking", "A.S. Degree", "31 units", 6, 0, 3, 0, "Beta draft", "02267", "1306"],
        [
          "Culinary Arts: Professional Cooking",
          "Certificate of Achievement, 30 to 60 units",
          "31 units",
          6,
          0,
          3,
          0,
          "Confirmed",
          "20520",
          "1306",
        ],
        [
          "Cybersecurity",
          "Certificate of Achievement, 16 to 30 units",
          "42 units",
          13,
          0,
          4,
          1,
          "Beta draft",
          "35313",
          "0708",
        ],
        ["Cybersecurity", "A.S. Degree", "42 units", 13, 0, 4, 1, "Beta draft", "35314", "0708"],
        ["Dance", "A.A. Degree", "25 units", 41, 0, 1, 0, "Beta draft", "02234", "1008"],
        [
          "Dance Foundations",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          13,
          0,
          0,
          0,
          "Beta draft",
          "36066",
          "1008",
        ],
        [
          "Dance Teaching",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          42,
          0,
          2,
          0,
          "Beta draft",
          "38756",
          "1008",
        ],
        [
          "Dance: Commercial Dance",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          36,
          0,
          1,
          0,
          "Beta draft",
          "37844",
          "1008",
        ],
        ["Data Science", "A.S. Degree", "21.5 to 22 units", 12, 0, 5, 0, "Beta draft", "46467", "0707"],
        [
          "Data Science",
          "Certificate of Achievement, 16 to 30 units",
          "21.5 to 22 units",
          12,
          0,
          5,
          0,
          "Beta draft",
          "46478",
          "0707",
        ],
        [
          "Dental Assisting",
          "Certificate of Achievement, 30 to 60 units",
          "33 units",
          10,
          0,
          0,
          0,
          "Beta draft",
          "20515",
          "1240",
        ],
        ["Dental Hygiene", "Bachelor of Science", "", null, 0, 10, null, "Directory", "", "1240"],
        [
          "Dental Hygiene",
          "Baccalaureate of Science (B.S.) Degree",
          "120 to 122 units",
          47,
          0,
          16,
          0,
          "Beta draft",
          "44153",
          "1240",
        ],
        ["Digital Arts: Computer Animation", "A.A. Degree", "30 units", 15, 0, 3, 0, "Beta draft", "15184", "0614"],
        [
          "Digital Arts: Computer Animation",
          "Certificate of Achievement, 30 to 60 units",
          "30 units",
          15,
          0,
          3,
          0,
          "Beta draft",
          "20486",
          "0614",
        ],
        ["Early Childhood Education", "A.S. T Degree", "24 units", 8, 0, 3, 0, "Beta draft", "32476", "1305"],
        ["Economics", "A.A. Degree", "17 to 17.5 units", 8, 0, 7, 0, "Beta draft", "02262", "2204"],
        ["Economics", "A.A- T Degree", "20 to 23.5 units", 18, 0, 15, 1, "Beta draft", "02262", "2204"],
        ["Education Studies", "A.A. Degree", "23 to 26.5 units", 45, 0, 19, 0, "Beta draft", "44982", "0801"],
        [
          "Education Studies: Special Education",
          "A.A. Degree",
          "28 to 32.5 units",
          53,
          0,
          20,
          0,
          "Beta draft",
          "44983",
          "0801",
        ],
        [
          "Education Studies: Special Education",
          "Certificate of Achievement, 16 to 30 units",
          "19 to 21 units",
          13,
          0,
          2,
          0,
          "Beta draft",
          "44984",
          "0801",
        ],
        [
          "Educational Technology",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          19,
          0,
          0,
          0,
          "Beta draft",
          "11804",
          "0860",
        ],
        [
          "Elementary Teacher Education",
          "A.A- T Degree",
          "33 to 36.5 units",
          24,
          0,
          11,
          0,
          "Beta draft",
          "32766",
          "4901",
        ],
        ["Energy Corps", "Noncredit program", "136 hours", 4, 0, 0, 0, "Confirmed", "36675", "0946"],
        ["Engineering", "A.S. Degree", "26 units", 6, 0, 6, 0, "Beta draft", "02221", "0901"],
        [
          "Engineering Design and Production Technology",
          "Certificate of Achievement, 16 to 30 units",
          "23 to 25.5 units",
          11,
          0,
          1,
          0,
          "Beta draft",
          "20506",
          "0953",
        ],
        [
          "Engineering Design Technology",
          "Certificate of Achievement, 16 to 30 units",
          "20 to 23 units",
          13,
          0,
          1,
          0,
          "Confirmed",
          "02226",
          "0953",
        ],
        ["Engineering Design Technology", "A.S. Degree", "23 to 24 units", 11, 0, 1, 0, "Beta draft", "09924", "0953"],
        ["Engineering Technology", "A.S. Degree", "24 to 27 units", 15, 0, 1, 0, "Beta draft", "31740", "0924"],
        [
          "Engineering Technology: Electrical and Electronic Engineering Design Technician",
          "Certificate of Achievement, 8 to 16 units",
          "14 to 15 units",
          6,
          0,
          0,
          0,
          "Beta draft",
          "35664",
          "0924",
        ],
        [
          "Engineering Technology: Electrical and Electronic Engineering Technician",
          "Certificate of Achievement, 16 to 30 units",
          "25 units",
          9,
          0,
          1,
          0,
          "Beta draft",
          "31919",
          "0924",
        ],
        [
          "Engineering Technology: Industrial Arts Education",
          "A.S. Degree",
          "22 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "02220",
          "0839",
        ],
        [
          "Engineering Technology: Industrial Engineering Technician",
          "Certificate of Achievement, 16 to 30 units",
          "26 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "31920",
          "0924",
        ],
        [
          "Engineering Technology: Mechanical Engineering Design Technician",
          "Certificate of Achievement, 16 to 30 units",
          "16 to 18 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "35665",
          "0924",
        ],
        [
          "Engineering Technology: Mechanical Engineering Technician",
          "Certificate of Achievement, 16 to 30 units",
          "27 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "31921",
          "0924",
        ],
        [
          "Engineering: Aerospace and Mechanical Specialty",
          "A.S. Degree",
          "34 to 40.5 units",
          19,
          0,
          11,
          0,
          "Beta draft",
          "35884",
          "0901",
        ],
        [
          "Engineering: Electrical Specialty",
          "A.S. Degree",
          "27 to 35.5 units",
          12,
          0,
          8,
          0,
          "Beta draft",
          "36260",
          "0901",
        ],
        ["English", "A.A. Degree", "19 to 19.5 units", 29, 0, 3, 0, "Beta draft", "02248", "1501"],
        ["English", "A.A- T Degree", "19 to 21 units", 79, 0, 23, 2, "Beta draft", "02248", "1501"],
        [
          "Entertainment Technology",
          "Certificate of Achievement, 30 to 60 units",
          "34.5 units",
          13,
          0,
          5,
          0,
          "Beta draft",
          "44401",
          "1006",
        ],
        [
          "Entrepreneurship-Small Business Growth",
          "Noncredit program",
          "72 hours",
          6,
          0,
          0,
          0,
          "Beta draft",
          "40651",
          "0506",
        ],
        [
          "Entry Level Quick Service Technician",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          4,
          0,
          2,
          1,
          "Beta draft",
          "41073",
          "0948",
        ],
        ["Esthetician", "A.S. Degree", "20 units", 12, 0, 0, 0, "Beta draft", "16308", "3007"],
        [
          "Esthetician",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          14,
          0,
          2,
          0,
          "Beta draft",
          "20535",
          "3007",
        ],
        [
          "Exercise Science: Athletic Injury Management",
          "Certificate of Achievement, 8 to 16 units",
          "14 units",
          7,
          0,
          2,
          0,
          "Beta draft",
          "35985",
          "1228",
        ],
        [
          "Exercise Science: Athletic Trainer Aide",
          "A.A. Degree",
          "30 units",
          26,
          2,
          8,
          0,
          "Beta draft",
          "14668",
          "1228",
        ],
        [
          "Exercise Science: Athletic Trainer Aide",
          "Certificate of Achievement, 16 to 30 units",
          "27 units",
          12,
          1,
          3,
          0,
          "Beta draft",
          "20514",
          "1228",
        ],
        ["Exercise Science: Fitness", "A.A. Degree", "28 units", 24, 2, 8, 0, "Beta draft", "14667", "0835"],
        [
          "Exercise Science: Fitness Specialist",
          "Certificate of Achievement, 16 to 30 units",
          "22 units",
          9,
          1,
          3,
          0,
          "Beta draft",
          "20495",
          "0835",
        ],
        [
          "Exercise Science: Fitness Trainer",
          "Certificate of Achievement, 8 to 16 units",
          "13 units",
          6,
          0,
          2,
          0,
          "Beta draft",
          "35987",
          "0835",
        ],
        ["Film Production", "A.A. Degree", "30 units", 25, 0, 4, 0, "Beta draft", "31739", "0612"],
        [
          "Film, Television and Electronic Media",
          "A.S. T Degree",
          "18 units",
          10,
          0,
          2,
          0,
          "Beta draft",
          "39132",
          "0604",
        ],
        [
          "Fine Art Photography",
          "Certificate of Achievement, 16 to 30 units",
          "16 to 17 units",
          14,
          0,
          1,
          0,
          "Beta draft",
          "39470",
          "1011",
        ],
        ["French", "A.A. Degree", "26 units", 6, 0, 4, 0, "Beta draft", "02236", "1102"],
        [
          "GED Test Preparation in English",
          "Noncredit program",
          "216 hours",
          42,
          0,
          0,
          0,
          "Beta draft",
          "33556",
          "4930",
        ],
        [
          "Gender and Sexuality in Visual and Cultural Studies",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "43129",
          "4903",
        ],
        ["Geography", "A.A- T Degree", "19 to 22 units", 11, 0, 7, 0, "Beta draft", "33343", "2206"],
        ["Geology", "A.S. T Degree", "26 units", 8, 0, 5, 0, "Beta draft", "33093", "1914"],
        ["German", "A.A. Degree", "18 units", 4, 0, 2, 0, "Beta draft", "02237", "1103"],
        ["Global Studies", "A.A. Degree", "24 units", 18, 0, 6, 0, "Beta draft", "09955", "2210"],
        [
          "Global Studies",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          19,
          0,
          6,
          0,
          "Beta draft",
          "20530",
          "2210",
        ],
        ["Global Studies", "A.A- T Degree", "21 to 23 units", 22, 0, 12, 0, "Beta draft", "09955", "2210"],
        [
          "Hairstyling",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          12,
          0,
          0,
          0,
          "Beta draft",
          "44393",
          "3007",
        ],
        ["Hairstyling", "A.S. Degree", "20 units", 12, 0, 0, 0, "Beta draft", "44451", "3007"],
        ["Health Education", "A.A. Degree", "20 to 20.5 units", 16, 1, 6, 0, "Beta draft", "36729", "0837"],
        ["History", "A.A- T Degree", "18 to 20 units", 97, 0, 30, 2, "Beta draft", "31749", "2205"],
        ["Human Resource Management", "A.A. Degree", "24 units", 13, 0, 3, 0, "Beta draft", "11397", "0506"],
        [
          "Human Resource Management",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          13,
          0,
          3,
          0,
          "Beta draft",
          "33840",
          "0506",
        ],
        [
          "Instructional MultiMedia",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          15,
          0,
          0,
          0,
          "Beta draft",
          "11805",
          "0860",
        ],
        [
          "Intermediate Level Technician",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          4,
          0,
          4,
          0,
          "Beta draft",
          "41074",
          "0948",
        ],
        [
          "International Studies: Global Resources",
          "A.A. Degree",
          "21 units",
          10,
          0,
          4,
          0,
          "Beta draft",
          "09956",
          "2210",
        ],
        [
          "International Studies: Global Resources",
          "Certificate of Achievement, 16 to 30 units",
          "21 units",
          10,
          0,
          4,
          0,
          "Beta draft",
          "20531",
          "2210",
        ],
        ["International Studies: World Cultures", "A.A. Degree", "18 units", 8, 0, 3, 0, "Beta draft", "09959", "2210"],
        [
          "International Studies: World Cultures",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          8,
          0,
          3,
          0,
          "Beta draft",
          "20533",
          "2210",
        ],
        [
          "Introduction to Basic Entrepreneurship",
          "Noncredit program",
          "72 hours",
          4,
          0,
          0,
          0,
          "Beta draft",
          "40652",
          "0506",
        ],
        ["Journalism", "A.A. Degree", "30 units", 16, 0, 5, 0, "Beta draft", "02214", "0602"],
        [
          "Journalism",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          15,
          0,
          6,
          0,
          "Beta draft",
          "20485",
          "0602",
        ],
        ["Journalism", "A.A- T Degree", "18 to 20.5 units", 18, 0, 9, 0, "Beta draft", "02214", "0602"],
        ["Kinesiology", "A.A- T Degree", "21 to 26.5 units", 95, 4, 18, 0, "Beta draft", "31746", "1270"],
        [
          "Law, Public Policy, and Society",
          "A.A- T Degree",
          "32 to 35 units",
          62,
          0,
          26,
          7,
          "Beta draft",
          "44491",
          "1401",
        ],
        [
          "LGBT Studies",
          "Certificate of Achievement, 8 to 16 units",
          "15 units",
          15,
          0,
          1,
          0,
          "Beta draft",
          "37716",
          "2299",
        ],
        [
          "Machine Tool Technology: Computer Numerical Control Programmer",
          "Certificate of Achievement, 30 to 60 units",
          "36 to 38.5 units",
          17,
          0,
          0,
          0,
          "Beta draft",
          "16721",
          "0956",
        ],
        [
          "Machine Tool Technology: Computer Numerical Control Programmer",
          "A.S. Degree",
          "36 to 38.5 units",
          17,
          0,
          0,
          0,
          "Beta draft",
          "30550",
          "0956",
        ],
        [
          "Machine Tool Technology: Coordinate Metrology",
          "Certificate of Achievement, 16 to 30 units",
          "17 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "33517",
          "0956",
        ],
        [
          "Machine Tool Technology: Machinist Option",
          "Certificate of Achievement, 16 to 30 units",
          "18.5 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "16718",
          "0956",
        ],
        [
          "Machine Tool Technology: Machinist Option",
          "A.S. Degree",
          "18.5 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "30549",
          "0956",
        ],
        [
          "Machine Tool Technology: Numerical Control Machine Operator Option",
          "A.S. Degree",
          "18.5 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "16720",
          "0956",
        ],
        [
          "Machine Tool Technology: Numerical Control Machine Operator Option",
          "Certificate of Achievement, 16 to 30 units",
          "18.5 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "19414",
          "0956",
        ],
        [
          "Machine Tool Technology: Tool and Die Maker Option",
          "Certificate of Achievement, 16 to 30 units",
          "22.5 units",
          11,
          0,
          0,
          0,
          "Beta draft",
          "16719",
          "0956",
        ],
        [
          "Machine Tool Technology: Tool and Die Maker Option",
          "A.S. Degree",
          "22.5 units",
          11,
          0,
          0,
          0,
          "Beta draft",
          "30551",
          "0956",
        ],
        ["Marine Biology", "A.S. Degree", "35 units", 12, 0, 5, 0, "Beta draft", "46199", "0401"],
        ["Mathematics", "A.S. T Degree", "21.5 to 22 units", 8, 0, 8, 0, "Beta draft", "32489", "1701"],
        [
          "Medical Assistant",
          "Certificate of Achievement, 16 to 30 units",
          "29.5 to 31 units",
          18,
          0,
          3,
          1,
          "Beta draft",
          "20512",
          "1208",
        ],
        ["Mental Health Worker", "A.A. Degree", "18 units", 7, 0, 1, 0, "Beta draft", "16846", "2104"],
        [
          "Mental Health Worker",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          7,
          0,
          1,
          0,
          "Beta draft",
          "20528",
          "2104",
        ],
        ["Microbiology", "A.A. Degree", "25 units", 5, 0, 3, 0, "Beta draft", "09963", "0403"],
        ["Music", "A.A- T Degree", "24 units", 23, 0, 10, 0, "Beta draft", "32563", "1004"],
        [
          "Music: Audio Systems Solutions",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          6,
          0,
          0,
          0,
          "Beta draft",
          "36573",
          "1005",
        ],
        ["Music: Commercial Music", "A.A. Degree", "31.5 units", 12, 0, 2, 0, "Beta draft", "09940", "1005"],
        [
          "Music: Commercial Music",
          "Certificate of Achievement, 30 to 60 units",
          "31.5 units",
          12,
          0,
          2,
          0,
          "Beta draft",
          "33834",
          "1005",
        ],
        [
          "Music: Commercial Music Performance",
          "Certificate of Achievement, 30 to 60 units",
          "36 units",
          15,
          0,
          8,
          0,
          "Beta draft",
          "44402",
          "1005",
        ],
        [
          "Music: Computer Music Performance",
          "Certificate of Achievement, 16 to 30 units",
          "17.5 units",
          6,
          0,
          0,
          0,
          "Beta draft",
          "42400",
          "1005",
        ],
        [
          "Native American and Indigenous Studies",
          "A.A. Degree",
          "21 units",
          20,
          0,
          3,
          0,
          "Beta draft",
          "44825",
          "2203",
        ],
        ["Natural Sciences - General", "A.S. Degree", "18 units", 85, 0, 38, 0, "Confirmed", "02202", "4902"],
        ["Network/Systems Administration", "A.S. Degree", "42 units", 31, 0, 11, 4, "Beta draft", "12136", "0708"],
        [
          "Network/Systems Administration",
          "Certificate of Achievement, 16 to 30 units",
          "17.5 units",
          5,
          0,
          2,
          2,
          "Beta draft",
          "20493",
          "0708",
        ],
        [
          "New Product Development and Fabrication",
          "A.S. Degree",
          "21 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "19092",
          "0956",
        ],
        [
          "New Product Development: Automotive Aftermarket Product Development Option",
          "Certificate of Achievement, 16 to 30 units",
          "16 to 17 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "19089",
          "0956",
        ],
        [
          "New Product Development: Automotive Aftermarket Product Development Option",
          "A.S. Degree",
          "16 to 17 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "19090",
          "0956",
        ],
        [
          "New Product Development: New Product Development and Fabrication Option",
          "Certificate of Achievement, 16 to 30 units",
          "21 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "19091",
          "0956",
        ],
        [
          "Non-Residential Lighting Technician",
          "Certificate of Achievement, 16 to 30 units",
          "17.5 units",
          8,
          8,
          0,
          0,
          "Beta draft",
          "44394",
          "0952",
        ],
        ["Nutrition and Dietics", "A.S. T Degree", "32 to 34 units", 14, 0, 9, 0, "Beta draft", "44497", "1306"],
        ["Paralegal", "A.A. Degree", "33 units", 33, 0, 2, 1, "Beta draft", "02247", "1402"],
        [
          "Paralegal",
          "Certificate of Achievement, 16 to 30 units",
          "28 units",
          28,
          0,
          1,
          1,
          "Beta draft",
          "20522",
          "1402",
        ],
        [
          "Pathway to Law School",
          "Certificate of Achievement, 16 to 30 units",
          "23 to 25.5 units",
          15,
          0,
          9,
          0,
          "Beta draft",
          "45886",
          "1401",
        ],
        ["Pharmacy Technology", "A.S. Degree", "32.5 to 33.5 units", 15, 0, 1, 0, "Beta draft", "02244", "1221"],
        [
          "Pharmacy Technology",
          "Certificate of Achievement, 30 to 60 units",
          "32.5 to 33.5 units",
          15,
          0,
          1,
          0,
          "Beta draft",
          "19415",
          "1221",
        ],
        ["Philosophy", "A.A- T Degree", "", null, null, null, null, "Beta draft", "32353", "1509"],
        ["Photography", "A.A. Degree", "26 units", 21, 0, 4, 0, "Beta draft", "02235", "1011"],
        ["Physical Education", "A.A. Degree", "25 to 35 units", 153, 4, 15, 0, "Beta draft", "02219", "0835"],
        ["Physical Therapist Assistant", "A.S. Degree", "44 units", 15, 0, 0, 0, "Beta draft", "02245", "1222"],
        ["Physics", "A.S. T Degree", "33.5 units", 10, 0, 9, 0, "Beta draft", "31750", "1902"],
        ["Plastics Manufacturing", "A.S. Degree", "21 units", 7, 0, 0, 0, "Beta draft", "09927", "0954"],
        [
          "Plastics Manufacturing",
          "Certificate of Achievement, 16 to 30 units",
          "17 to 18 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "20508",
          "0954",
        ],
        ["Political Science", "A.A- T Degree", "", null, null, null, null, "Beta draft", "32485", "2207"],
        ["Pre GED", "Noncredit program", "144 hours", 2, 0, 0, 0, "Beta draft", "36283", "4930"],
        ["Pre GED Spanish", "Noncredit program", "144 hours", 2, 0, 0, 0, "Beta draft", "36281", "4930"],
        ["Professional Accounting", "A.A. Degree", "42 units", 18, 0, 7, 0, "Beta draft", "02207", "0502"],
        [
          "Professional Accounting",
          "Certificate of Achievement, 30 to 60 units",
          "45 units",
          19,
          0,
          8,
          0,
          "Beta draft",
          "18956",
          "0502",
        ],
        ["Psychology", "A.A- T Degree", "20 units", 18, 0, 3, 0, "Beta draft", "31827", "2001"],
        ["Public Health", "A.S. T Degree", "24 to 25.5 units", 21, 1, 9, 0, "Confirmed", "45549", "1201"],
        ["Public Health Science", "A.S. T Degree", "24 to 25.5 units", 21, 1, 9, 0, "Beta draft", "42020", "1201"],
        [
          "Public Relations",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          17,
          0,
          6,
          0,
          "Beta draft",
          "09960",
          "0606",
        ],
        [
          "Race and Ethnicity in Visual and Cultural Studies",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "43130",
          "4903",
        ],
        ["Real Estate", "A.A. Degree", "18 to 19 units", 11, 0, 5, 0, "Beta draft", "02212", "0511"],
        [
          "Real Estate",
          "Certificate of Achievement, 16 to 30 units",
          "24 to 25.5 units",
          13,
          0,
          8,
          0,
          "Beta draft",
          "09907",
          "0511",
        ],
        ["Registered Nursing", "A.S. Degree", "36 units", 11, 0, 3, 0, "Beta draft", "02239", "1230"],
        ["Religious Studies", "A.A. Degree", "18 units", 8, 0, 0, 0, "Beta draft", "32223", "1510"],
        [
          "Religious Studies",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "32224",
          "1510",
        ],
        ["Renewable Energy", "Noncredit program", "170 hours", 2, 0, 0, 0, "Beta draft", "42264", "0946"],
        [
          "Social Justice Studies: African American Studies",
          "A.A- T Degree",
          "18 to 19.5 units",
          14,
          0,
          4,
          0,
          "Beta draft",
          "39218",
          "2201",
        ],
        [
          "Social Justice Studies: Chicano Studies",
          "A.A- T Degree",
          "18 units",
          32,
          0,
          7,
          0,
          "Beta draft",
          "43535",
          "2201",
        ],
        [
          "Social Justice Studies: Gender Studies",
          "A.A- T Degree",
          "18 to 19.5 units",
          27,
          0,
          5,
          0,
          "Beta draft",
          "43541",
          "2201",
        ],
        [
          "Social Justice Studies: LGBTQ Studies",
          "A.A- T Degree",
          "18 to 19 units",
          21,
          0,
          4,
          0,
          "Beta draft",
          "42261",
          "2201",
        ],
        ["Sociology", "A.A- T Degree", "19 to 19.5 units", 16, 0, 9, 1, "Beta draft", "30761", "2208"],
        ["Spanish", "A.A- T Degree", "22 units", 9, 0, 6, 2, "Beta draft", "32510", "1105"],
        [
          "Spanish for Non-Heritage Students",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          4,
          0,
          4,
          1,
          "Beta draft",
          "43127",
          "1105",
        ],
        [
          "Spanish Language for Heritage Speakers",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          4,
          0,
          4,
          1,
          "Beta draft",
          "43128",
          "1105",
        ],
        [
          "Speech-Language Pathology Aide",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          9,
          0,
          0,
          0,
          "Beta draft",
          "20513",
          "1220",
        ],
        ["Speech-Language Pathology Assistant", "A.S. Degree", "59 units", 16, 0, 1, 0, "Beta draft", "12204", "1220"],
        ["Studio Arts", "A.A- T Degree", "27 units", 14, 0, 4, 0, "Beta draft", "32622", "1002"],
        [
          "Technology in Visual and Cultural Studies",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "43131",
          "4901",
        ],
        ["Theatre Arts", "A.A- T Degree", "18.5 to 19 units", 14, 0, 11, 0, "Beta draft", "32667", "1007"],
        [
          "Theatre Arts: Acting or Technical",
          "A.A. Degree",
          "36 to 36.5 units",
          21,
          0,
          11,
          0,
          "Beta draft",
          "11396",
          "1007",
        ],
        ["Visual and Cultural Studies", "A.A. Degree", "24 units", 42, 0, 2, 0, "Beta draft", "35166", "1001"],
        ["Vocational Accounting", "A.A. Degree", "26 units", 14, 0, 9, 1, "Beta draft", "09899", "0502"],
        [
          "Vocational Accounting",
          "Certificate of Achievement, 16 to 30 units",
          "16 units",
          7,
          0,
          6,
          0,
          "Beta draft",
          "19409",
          "0502",
        ],
        [
          "Vocational English as a Second Language",
          "Noncredit program",
          "117 to 153 hours",
          6,
          0,
          0,
          0,
          "Beta draft",
          "24025",
          "4931",
        ],
        ["Welding Technology: Aerospace Welding", "A.S. Degree", "18 units", 4, 0, 0, 0, "Beta draft", "45261", "0956"],
        [
          "Welding Technology: Aerospace Welding",
          "Certificate of Achievement, 16 to 30 units",
          "20 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "45296",
          "0956",
        ],
        [
          "Welding Technology: Arc Welding",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "18961",
          "0956",
        ],
        [
          "Welding Technology: Combination Welder",
          "A.S. Degree",
          "25 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "45262",
          "0956",
        ],
        [
          "Welding Technology: Combination Welder",
          "Certificate of Achievement, 16 to 30 units",
          "25 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "45298",
          "0956",
        ],
        [
          "Welding Technology: Gas Tungsten Arc Welding",
          "Certificate of Achievement, 16 to 30 units",
          "18 units",
          4,
          0,
          0,
          0,
          "Beta draft",
          "19413",
          "0956",
        ],
        ["Welding Technology: Pipe Welding", "A.S. Degree", "23 units", 7, 0, 0, 0, "Beta draft", "09931", "0956"],
        [
          "Welding Technology: Pipe Welding",
          "Certificate of Achievement, 16 to 30 units",
          "23 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "18960",
          "0956",
        ],
        [
          "Welding Technology: Process Pipe Welding",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "45255",
          "0956",
        ],
        [
          "Welding Technology: Process Pipe Welding",
          "A.S. Degree",
          "",
          null,
          null,
          null,
          null,
          "Beta draft",
          "45259",
          "0956",
        ],
        [
          "Welding Technology: Structural Steel Fabricator",
          "A.S. Degree",
          "23 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "45260",
          "0956",
        ],
        [
          "Welding Technology: Structural Steel Fabricator",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          7,
          0,
          0,
          0,
          "Beta draft",
          "45297",
          "0956",
        ],
        [
          "Welding Technology: Welding Fabrication and Layout",
          "Certificate of Achievement, 16 to 30 units",
          "19 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "18481",
          "0956",
        ],
        [
          "Welding Technology: Welding Fabrication and Layout",
          "A.S. Degree",
          "19 units",
          5,
          0,
          0,
          0,
          "Beta draft",
          "32749",
          "0956",
        ],
        [
          "Whole Residential Electrician",
          "Certificate of Achievement, 16 to 30 units",
          "27.5 units",
          18,
          18,
          0,
          0,
          "Beta draft",
          "44395",
          "0952",
        ],
        ["Women in Management", "A.A. Degree", "24 units", 11, 0, 1, 0, "Beta draft", "35693", "2201"],
        [
          "Women in Management",
          "Certificate of Achievement, 16 to 30 units",
          "24 units",
          11,
          0,
          1,
          0,
          "Beta draft",
          "35694",
          "2201",
        ],
        ["Women's and Gender Studies", "A.A. Degree", "18 units", 29, 0, 0, 0, "Beta draft", "14275", "2201"],
        [
          "Woodworking Manufacturing Technologies",
          "A.S. Degree",
          "19 to 24 units",
          21,
          0,
          4,
          0,
          "Beta draft",
          "09923",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies",
          "Certificate of Achievement, 16 to 30 units",
          "19 to 24 units",
          20,
          0,
          4,
          0,
          "Beta draft",
          "20503",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: Cabinetmaking",
          "A.S. Degree",
          "18 to 24 units",
          20,
          0,
          3,
          0,
          "Beta draft",
          "15512",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: Cabinetmaking",
          "Certificate of Achievement, 16 to 30 units",
          "18 to 24 units",
          20,
          0,
          3,
          0,
          "Beta draft",
          "20504",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: CNC Woodworking",
          "Certificate of Achievement, 16 to 30 units",
          "19 to 24 units",
          8,
          0,
          0,
          0,
          "Beta draft",
          "33901",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: Furniture Design",
          "A.S. Degree",
          "18 to 20 units",
          14,
          0,
          0,
          0,
          "Beta draft",
          "46505",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: Furniture Design",
          "Certificate of Achievement, 16 to 30 units",
          "18 to 20 units",
          14,
          0,
          0,
          0,
          "Beta draft",
          "46506",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: Furniture Making",
          "A.S. Degree",
          "18 to 25.5 units",
          45,
          0,
          3,
          0,
          "Beta draft",
          "15511",
          "0952",
        ],
        [
          "Woodworking Manufacturing Technologies: Furniture Making",
          "Certificate of Achievement, 16 to 30 units",
          "18 to 25.5 units",
          43,
          0,
          3,
          0,
          "Beta draft",
          "20505",
          "0952",
        ],
        ["Workforce Preparedness", "Noncredit program", "144 hours", 2, 0, 0, 0, "Beta draft", "37745", "4930"],
        ["Zoology", "A.A. Degree", "32 units", 8, 0, 5, 0, "Beta draft", "02205", "0407"],
      ],
      pp = {
        1007: "Dramatic Arts",
        2105: "Administration of Justice",
        4930: "General Work Experience",
        "0956": "Manufacturing and Industrial Technology",
        "0850": "Sign Language",
        2202: "Anthropology",
        1012: "Applied Photography",
        "0201": "Architecture and Architectural Technology",
        1002: "Art",
        1030: "Graphic Art and Design",
        1001: "Fine Arts, General",
        2203: "Ethnic Studies",
        "0835": "Physical Education",
        "0949": "Automotive Collision Repair",
        "0948": "Automotive Technology",
        "0401": "Biology, General",
        "0430": "Biotechnology and Biomedical Technology",
        2201: "Women's Studies",
        2003: "Behavioral Science",
        "0402": "Botany, General",
        "0505": "Business Administration",
        "0506": "Business Management",
        "0509": "Marketing and Distribution",
        "0508": "International Business and Trade",
        "0514": "Office Technology/Office Computer Applications",
        "0511": "Real Estate",
        2104: "Social Work and Human Services",
        "0954": "Chemical Technology",
        1905: "Chemistry, General",
        1305: "Child Development/Early Care and Education",
        1107: "Chinese",
        "0709": "World Wide Web Administration",
        1506: "Speech Communication",
        1261: "Community Health Care Worker",
        "0707": "Computer Software Development",
        "0706": "Computer Science (Transfer)",
        "0702": "Software Applications",
        "0799": "Other Information Technology",
        3007: "Cosmetology and Barbering",
        1507: "Creative Writing",
        1306: "Nutrition, Foods, and Culinary Arts",
        1307: "Restaurant and Food Services and Management",
        "0708": "Computer Infrastructure and Support",
        1008: "Dance",
        1240: "Dental Hygiene",
        "0614": "Animation",
        2204: "Economics",
        "0801": "Education, General",
        "0860": "Educational Technology",
        4901: "Liberal Studies",
        "0946": "Energy Systems Technology",
        "0901": "Engineering, General (requires Calculus) (Transfer)",
        "0953": "Drafting Technology",
        "0924": "Engineering Technology, General (requires Trigonometry)",
        "0839": "Industrial Arts (Transfer)",
        1501: "English",
        1006: "Technical Theater",
        1228: "Athletic Training and Sports Medicine",
        "0612": "Film Production",
        "0604": "Television (including combined TV/Film/Video)",
        1011: "Photography",
        1102: "French",
        4903: "Humanities and Fine Arts",
        2206: "Geography",
        1914: "Geology",
        1103: "German",
        2210: "International Studies",
        "0837": "Health Education",
        2205: "History",
        "0602": "Journalism",
        1270: "Kinesiology",
        1401: "Law, General",
        2299: "Other Social Sciences",
        1701: "Mathematics, General",
        1208: "Medical Assisting",
        "0403": "Microbiology",
        1004: "Music",
        1005: "Commercial Music",
        4902: "Biological and Physical Sciences (and Mathematics)",
        "0952": "Construction Crafts Technology",
        1402: "Paralegal",
        1221: "Pharmacy Technology",
        1509: "Philosophy",
        1222: "Physical Therapist Assistant",
        1902: "Physics, General",
        2207: "Political Science",
        "0502": "Accounting",
        2001: "Psychology, General",
        1201: "Health Occupations, General",
        "0606": "Public Relations",
        1230: "Registered Nursing",
        1510: "Religious Studies",
        2208: "Sociology",
        1105: "Spanish",
        1220: "Speech/Language Pathology and Audiology",
        4931: "Vocational ESL",
        "0407": "Zoology, General",
      },
      xm = {
        "Construction Trades Pre-Apprenticeship": ["0952", "4930"],
        "Foreman Training": ["0956"],
        "Ironworker Apprenticeship \u2014 Detailing": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 1": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 2": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 3": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 4": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 5": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 6": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 7": ["0956"],
        "Ironworker Apprenticeship \u2014 Reinforcing, Period 8": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 2": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 3": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 4": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 5": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 6": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 7": ["0956"],
        "Ironworker Apprenticeship \u2014 Structural, Period 8": ["0956"],
        "Ironworker Architectural 2": ["0956"],
        "Ironworker Architectural 3": ["0956"],
        "Ironworker Structural Steel 1": ["0956"],
        "Ironworker Structural Steel 2": ["0956"],
        "Ironworker Structural, Architectural and Ornamental 1": [],
        "Ironworker Welding 3": ["0956"],
        "Metal Building Erection 1 / Foreman Training": ["0956"],
        "Algebra Intermediate": ["1701"],
        "AP 2-D Art and Design": ["1009"],
        "AP 3-D Art and Design": ["1009"],
        "AP Computer Science A": ["0707"],
        "AP Computer Science AB": ["0707"],
        "AP Precalculus": ["1701"],
        "ASE A1 \u2014 Engine Repair": ["0948"],
        "ASE A5 \u2014 Brakes": ["0948"],
        "ASE A7 \u2014 Heating and Air Conditioning": ["0948"],
        "CLEP College Algebra": ["1701"],
        "CLEP Information Systems": ["0702"],
        "CLEP Precalculus": ["1701"],
        "CLEP Trigonometry": ["1701"],
        "College Algebra": ["1701"],
        "CompTIA Network+": ["0702", "0708"],
        "Elementary Japanese 1": ["1108"],
        "Elementary Spanish 2": ["1105"],
        "Introduction to Computer Information Systems": ["0702"],
        "Introduction to Philosophy": ["1509"],
        "Intuit QuickBooks Online Certified User": ["0502"],
        "Plant Propagation": ["0901", "1102"],
        "Teaching Beginning Piano": ["1005"],
        Trigonometry: ["1701"],
      },
      hp = {
        "adult-nlma-welding-metal-fabrication": ["0956"],
        "adult-abc-cosmetology": ["3007"],
        "adult-abc-dental-assistant": ["1240"],
        "adult-abc-medical-assistant": ["1208"],
        "adult-abc-pharmacy-technician": ["1221"],
        "adult-downey-certified-nursing-assistant-cna": ["1230"],
        "adult-downey-court-reporting-cart": ["0514"],
        "adult-downey-dental-orthodontic-assistant": ["1240"],
        "adult-downey-esthetician": ["3007"],
        "adult-downey-medical-assistant": ["1208"],
        "adult-downey-medical-assistant-phlebotomist": ["1208"],
        "adult-downey-medical-biller-coder": ["0514"],
        "adult-downey-vocational-nursing-lvn": ["1230"],
        "adult-nlma-administrative-assistant-career-pathway": ["0506", "0514"],
        "adult-nlma-adobe-photoshop-cc-beginning-and-advanced": ["0614", "1030"],
        "adult-nlma-coronal-polishing-class": ["1240"],
        "adult-nlma-medical-assistant-administrative-clinical": ["1208"],
        "adult-nlma-medical-billing-coding": ["0514"],
        "adult-nlma-microsoft-office-applications-inferred-program": ["0514", "0702", "0707"],
        "adult-nlma-nurse-assistant-pre-certification-cna": ["1230"],
        "adult-nlma-office-assistant-career-pathway": ["0514", "4930"],
        "adult-nlma-office-manager-certificate": ["0506", "0514", "4930"],
        "adult-nlma-pharmacy-technician": ["1221"],
        "adult-nlma-preschool-childcare-professions-certificate-program": ["1305"],
        "adult-nlma-real-estate-examination-preparation-pathway": ["0511"],
      },
      Lm = (e) => (e.indexOf("Noncredit") === 0 ? "noncredit" : e.indexOf("Certificate") === 0 ? "cert" : "degree"),
      Ep = Tp.map((e, t) => ({
        id: "live-" + t,
        title: e[0],
        award: e[1],
        total: e[2],
        courses: e[3],
        here: e[4],
        adopt: e[5],
        consider: e[6],
        record: e[7],
        kind: Lm(e[1]),
        cn: e[8],
        step: "start",
      })),
      _i = Ep.concat(Pt)
        .slice()
        .sort((e, t) =>
          e.title < t.title ? -1 : e.title > t.title ? 1 : e.award < t.award ? -1 : e.award > t.award ? 1 : 0,
        ),
      Dc = "iron-and-steel",
      Rm = "Iron and Steel",
      Ip = "all-programs",
      Mm = "All programs",
      Bm = ["as", "reinf", "struct", "preapp"],
      xp = (() => {
        let e = Object.keys(pp).map((t) => {
          let n = Ep.filter((i, o) => Tp[o][9] === t),
            r = t === "0956" ? Pt.filter((i) => Bm.indexOf(i.id) >= 0) : [];
          return {
            id: t,
            name: pp[t],
            top4: t,
            iron: !1,
            progs: n.concat(r),
            adult: Wr.filter((i) => (hp[i.id] || []).indexOf(t) >= 0),
          };
        });
        return (
          e.push({
            id: Dc,
            name: Rm,
            top4: "0956",
            iron: !0,
            progs: Pt,
            adult: Wr.filter((t) => (hp[t.id] || []).indexOf("0956") >= 0),
          }),
          e.sort((t, n) => (t.name < n.name ? -1 : t.name > n.name ? 1 : 0))
        );
      })(),
      Lp = { id: Ip, name: Mm, top4: "", iron: !1, all: !0, progs: _i, adult: Wr },
      jn = [Lp].concat(xp),
      Ra = (e) => jn.find((t) => t.id === e) || jn.find((t) => t.id === Dc) || jn[0],
      Wa = (e) =>
        e
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .trim(),
      Rp = (e) => {
        let t = Wa(e);
        if (t)
          return t === "all" || t === "all programs" || t === Ip ? Lp : jn.find((n) => n.id === t || Wa(n.name) === t);
      },
      Mp = (e) => (e.all ? "CPL Pathways: Cerritos College" : "CPL Pathways: Cerritos " + e.name),
      Nm = (e) => {
        let t = e.filter((r) => r.here !== null && r.here !== void 0);
        return t.length ? t.filter((r) => (r.here || 0) > 0).length + " with CPL" : "CPL not on file";
      },
      gp = (e) => {
        let t = e.progs.length;
        return t + (t === 1 ? " program" : " programs") + " \xB7 " + Nm(e.progs);
      },
      Bp = () => {
        try {
          let e = new URLSearchParams(window.location.search).get("pathway"),
            t = new URLSearchParams(window.location.hash.replace(/^#\/?/, "")).get("pathway"),
            n = Rp(e || t || "");
          if (n) return n.id;
        } catch {}
        return Dc;
      };
    function mp(e) {
      let t = (n) => e.progs.filter((r) => Gp(r, n)).length;
      return [
        ["", "All", e.progs.length],
        ["degree", "Degrees", t("degree")],
        ["cert", "Certificates", t("cert")],
        ["noncredit", "Noncredit", t("noncredit")],
        ["adult", "Adult school", e.adult.length],
        ["here", "Earn credit here", t("here")],
        ["adopt", "Could adopt", t("adopt")],
        ["consider", "Statewide recommendations", t("consider")],
      ];
    }
    function Dm(e) {
      if (e.all) return dt.slice();
      if (e.iron) {
        let t = {};
        return (
          Pt.forEach((n) =>
            (Vi[n.id] || []).forEach((r) => {
              t[r] = !0;
            }),
          ),
          dt.filter((n) => yn(n).some((r) => t[r]))
        );
      }
      return dt.filter((t) => (xm[t.name] || []).indexOf(e.top4) >= 0);
    }
    var Wm = ["Programs", "Credentials"],
      Om =
        "CLEP: Calculus, College Algebra, College Algebra - Trigonometry, Pre-Calculus (3 units each, passing score 50)",
      Ft = [
        { code: "Area 1A", t: "English Composition", u: "3 units", note: "In class" },
        { code: "Area 1B", t: "Oral Communication & Critical Thinking", u: "3 units", note: "In class" },
        { code: "Area 2", t: "Mathematical Concepts & Quantitative Reasoning", u: "3 units", note: Om },
        {
          code: "Area 3",
          t: "Arts & Humanities",
          u: "3 units",
          note: "CLEP: American Literature, Analyzing and Interpreting Literature, Humanities, Western Civilization I, Western Civilization II (passing score 50); French Level II (59); German Level II (60); Spanish Level II and Spanish with Writing Level II (63); 3 units each",
        },
        {
          code: "Area 4",
          t: "Social & Behavioral Sciences",
          u: "3 units",
          note: "CLEP: American Government, History of the United States I, History of the United States II, Human Growth and Development, Introductory Psychology, Introductory Sociology, Principles of Macroeconomics, Principles of Microeconomics, Western Civilization I, Western Civilization II (3 units each, passing score 50)",
        },
        {
          code: "Area 5",
          t: "Natural Sciences",
          u: "3 units",
          note: "CLEP: Biology, Chemistry, Natural Sciences (3 units each, passing score 50)",
        },
        { code: "Area 6", t: "Ethnic Studies", u: "3 units", note: "In class" },
        { code: "Area 7", t: "American Institutions", u: "3 units", note: "In class" },
      ],
      Tc = {
        "Area 1A": [
          { code: "ENGL C1000", title: "Academic Reading and Writing", units: "4.0", cb05: "A", cvc: "15956676" },
          { code: "ENGL C1000E", title: "Academic Reading and Writing", units: "4.5", cb05: "A", cvc: "15956677" },
          {
            code: "EMLS 180",
            title: "College Composition for Multilingual Students",
            units: "5.0",
            cb05: null,
            cvc: "16006184",
          },
        ],
        "Area 1B": [
          { code: "BCOT 148", title: "Effective Business Presentations#", units: "3.0", cb05: "B", cvc: "1432933" },
          {
            code: "COMM 100",
            title: "Introduction to Communications Studies",
            units: "3.0",
            cb05: "A",
            cvc: "10655797",
          },
          {
            code: "COMM 103",
            title: "Argumentation, Persuasion, and Critical Thinking",
            units: "3.0",
            cb05: "A",
            cvc: "10655799",
          },
          { code: "COMM 125", title: "Organizational Communication#", units: "3.0", cb05: "B", cvc: "10655803" },
          { code: "COMM 132", title: "Small Group Communication#", units: "3.0", cb05: "A", cvc: "10655806" },
          { code: "COMM C1000", title: "Introduction to Public Speaking", units: "3.0", cb05: "A", cvc: "15956671" },
          { code: "COMM C1004", title: "Interpersonal Communication*#", units: "3.0", cb05: null, cvc: "16006182" },
          {
            code: "CIS 101",
            title: "Introduction to Computer Information Systems#",
            units: "3.0",
            cb05: "A",
            cvc: "1049412",
          },
          {
            code: "CIS 102",
            title: "Introduction To Microcomputer Hardware and Applications Software#",
            units: "3.5",
            cb05: "A",
            cvc: "1049411",
          },
          { code: "CIS 103", title: "Computer Programming Logic#", units: "3.5", cb05: "A", cvc: "1049410" },
          { code: "ENGL C1001", title: "Critical Thinking and Writing", units: "4.0", cb05: "A", cvc: "15956673" },
          {
            code: "ENGL C1003",
            title: "Critical Thinking Through Literature",
            units: "4.0",
            cb05: null,
            cvc: "16006211",
          },
          {
            code: "ENGT 131",
            title: "Design Fundamentals Including 3D Modeling#",
            units: "3.0",
            cb05: "B",
            cvc: "1082785",
          },
          {
            code: "PHIL 103",
            title: "Philosophical Reasoning: Critical Thinking in Philosophy",
            units: "3.0",
            cb05: "A",
            cvc: "1073297",
          },
          { code: "PHIL 106", title: "Introduction to Logic and Argument#", units: "3.0", cb05: "A", cvc: "1049314" },
          { code: "PSYC 103", title: "Critical Thinking In Psychology", units: "3.0", cb05: "A", cvc: "1078239" },
          {
            code: "READ 103",
            title: "Critical Thinking and Academic Literacy",
            units: "3.0",
            cb05: "A",
            cvc: "12801675",
          },
        ],
        "Area 2": [
          { code: "BA 130", title: "Business Statistics (cross-listed)", units: "3.0", cb05: null, cvc: "15975515" },
          {
            code: "ECON 210",
            title: "Applied Introductory Statistics for Economics",
            units: "4.0",
            cb05: "A",
            cvc: "15580047",
          },
          { code: "MATH 104", title: "Survey of Mathematics#", units: "4.0", cb05: "B", cvc: "14928675" },
          { code: "MATH 110A", title: "Mathematics for Elementary Teachers#", units: "3.0", cb05: "A", cvc: "1071429" },
          { code: "MATH 110B", title: "Mathematics for Elementary Teachers#", units: "3.0", cb05: "A", cvc: "1071430" },
          { code: "MATH 114", title: "College Algebra", units: "4.0", cb05: "A", cvc: "1062830" },
          { code: "MATH 115", title: "Finite Mathematics", units: "4.0", cb05: null, cvc: "1062755" },
          {
            code: "MATH 116",
            title: "Calculus for Managerial, Biological and Social Sciences",
            units: "4.0",
            cb05: "A",
            cvc: "1049454",
          },
          { code: "MATH 130", title: "Business Statistics (cross-listed)", units: "3.0", cb05: null, cvc: "15975517" },
          { code: "MATH 140", title: "Trigonometry#", units: "3.0", cb05: "B", cvc: "1062831" },
          { code: "MATH 155", title: "Precalculus", units: "5.0", cb05: "B", cvc: "1433051" },
          { code: "MATH 155S", title: "Enhanced Precalculus", units: "5.5", cb05: "C", cvc: "15975513" },
          { code: "MATH 160", title: "Discrete Mathematics", units: "4.0", cb05: null, cvc: "1073171" },
          { code: "MATH 170", title: "Analytic Geometry and Calculus I", units: "4.0", cb05: "A", cvc: "1048916" },
          { code: "MATH 190", title: "Analytic Geometry and Calculus II", units: "4.0", cb05: "A", cvc: "1048917" },
          { code: "MATH 225", title: "Calculus III", units: "5.0", cb05: "A", cvc: "2138965" },
          {
            code: "MATH 250",
            title: "Linear Algebra and Differential Equations",
            units: "5.0",
            cb05: "A",
            cvc: "1048919",
          },
          { code: "PSYC 210", title: "Elementary Statistics", units: "4.0", cb05: "A", cvc: "1048929" },
          { code: "STAT C1000", title: "Introduction to Statistics", units: "4.0", cb05: "A", cvc: "15956672" },
          { code: "STAT C1000E", title: "Introduction to Statistics", units: "4.5", cb05: null, cvc: "15975512" },
        ],
        "Area 3": [
          { code: "AFRS 111", title: "The Rhetoric of Black Resistance", units: "3.0", cb05: null, cvc: "15975516" },
          { code: "AFRS 215", title: "Hip-Hop as Cultural Expression*#", units: "3.0", cb05: null, cvc: "15977464" },
          { code: "AFRS 222", title: "African Spirituality*", units: "3.0", cb05: null, cvc: "15977468" },
          {
            code: "AFRS 230",
            title: "Black Characters in Japanese Anime and Manga*",
            units: "3.0",
            cb05: null,
            cvc: "15977470",
          },
          {
            code: "ARCH 110",
            title: "Introduction to Architecture and Environmental Design#",
            units: "3.0",
            cb05: "A",
            cvc: "1049286",
          },
          { code: "ARCH 112", title: "History of Architecture", units: "3.0", cb05: "A", cvc: "1049287" },
          { code: "ART 100", title: "Introduction to World Art", units: "3.0", cb05: "A", cvc: "1071396" },
          { code: "ART 102", title: "Art History II: Renaissance to Rococo", units: "3.0", cb05: "A", cvc: "1049398" },
          {
            code: "ART 103",
            title: "Art History III: Neoclassical to Present",
            units: "3.0",
            cb05: "A",
            cvc: "1049399",
          },
          { code: "ART 104", title: "African Art History", units: "3.0", cb05: null, cvc: "1073288" },
          {
            code: "ART 105A",
            title: "The Arts of Latin America and the Caribbean: Pre-Columbian",
            units: "3.0",
            cb05: "A",
            cvc: "1673480",
          },
          {
            code: "ART 105B",
            title: "The Arts of Latin America and the Caribbean: Colonial to the Present",
            units: "3.0",
            cb05: "A",
            cvc: "1673481",
          },
          { code: "ART 106", title: "Mexican Art", units: "3.0", cb05: null, cvc: "1073289" },
          { code: "ART 107", title: "Asian Art History", units: "3.0", cb05: null, cvc: "1049396" },
          {
            code: "ART 108",
            title: "Black Images in Popular Culture (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1432884",
          },
          {
            code: "ART 109",
            title: "Gender and Sexuality In Art (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1432885",
          },
          { code: "ART 110", title: "Freehand Drawing#", units: "3.0", cb05: "A", cvc: "1049272" },
          { code: "ART 110A", title: "Drawing In and Out of History", units: "3.0", cb05: null, cvc: "15919138" },
          { code: "ART 113", title: "Art, Science, and Technology", units: "3.0", cb05: "A", cvc: "1840293" },
          { code: "ART 116", title: "Beginning Printmaking#", units: "3.0", cb05: "A", cvc: "1071398" },
          { code: "ART 118", title: "History of Women in Visual Arts", units: "3.0", cb05: "A", cvc: "2232655" },
          { code: "ART 119A", title: "Introduction to Museum Studies#", units: "3.0", cb05: null, cvc: "15919106" },
          { code: "ART 120", title: "Two-Dimensional Design#", units: "3.0", cb05: "A", cvc: "1052191" },
          { code: "ART 123", title: "African Cinema", units: "3.0", cb05: null, cvc: "15842961" },
          { code: "ART 124", title: "Introduction to Media Studies", units: "3.0", cb05: "B", cvc: "10655783" },
          {
            code: "ART 125",
            title: "Introduction to Visual and Cultural Studies (cross-listed)",
            units: "3.0",
            cb05: "B",
            cvc: "2139034",
          },
          {
            code: "ART 126",
            title: "History of Furniture Design (cross-listed)",
            units: "3.0",
            cb05: "B",
            cvc: "15842776",
          },
          { code: "ART 130A", title: "Fundamentals of Painting#", units: "3.0", cb05: "A", cvc: "1049394" },
          { code: "ART 150", title: "Introduction to Ceramics#", units: "3.0", cb05: "A", cvc: "1069965" },
          {
            code: "ART 159",
            title: "Ceramics - History, Themes and Practice#",
            units: "3.0",
            cb05: null,
            cvc: "15919140",
          },
          {
            code: "ART 186",
            title: "Computer Graphics with Adobe Illustrator#",
            units: "3.0",
            cb05: "B",
            cvc: "1073103",
          },
          { code: "ART 192", title: "Photoshop/Digital Imaging#", units: "3.0", cb05: "B", cvc: "1078175" },
          { code: "ART 193", title: "Motion Picture Editing#", units: "3.0", cb05: "B", cvc: "1432889" },
          {
            code: "ART 193A",
            title: "The Art and History of Motion Picture Editing",
            units: "3.0",
            cb05: null,
            cvc: "15919144",
          },
          {
            code: "ART 200",
            title: "Special Topics in Visual and Cultural Studies (cross-listed)#",
            units: "3.0",
            cb05: null,
            cvc: "2139035",
          },
          {
            code: "ARTH C1100",
            title: "Survey of Art from Prehistory to the Medieval Era",
            units: "3.0",
            cb05: null,
            cvc: "16006155",
          },
          { code: "ART 207", title: "Women and Media", units: "3.0", cb05: "A", cvc: "2232656" },
          { code: "ASL 110", title: "American Sign Language I#", units: "4.0", cb05: "A", cvc: "1083581" },
          { code: "ASL 111", title: "American Sign Language II", units: "4.0", cb05: "A", cvc: "1078172" },
          { code: "ASL 210", title: "American Sign Language III#", units: "4.0", cb05: "A", cvc: "1077379" },
          { code: "ASL 211", title: "American Sign Language IV#", units: "4.0", cb05: null, cvc: "1083583" },
          { code: "ASL 220", title: "Deaf Culture", units: "3.0", cb05: "A", cvc: "1083582" },
          { code: "CHIN 101", title: "Elementary Chinese I#", units: "5.0", cb05: "A", cvc: "1082812" },
          { code: "CHIN 102", title: "Elementary Chinese II#", units: "5.0", cb05: "A", cvc: "1078179" },
          { code: "CHIN 201", title: "Intermediate Chinese I", units: "5.0", cb05: "A", cvc: "1083587" },
          { code: "CHIN 202", title: "Intermediate Chinese II", units: "5.0", cb05: "A", cvc: "1432948" },
          { code: "CHIN 260", title: "Chinese Culture and Society", units: "3.0", cb05: null, cvc: "1840345" },
          { code: "COMM 140", title: "Oral Interpretation of Literature#", units: "3.0", cb05: "A", cvc: "10655807" },
          { code: "COMM 148", title: "Readers' Theatre#", units: "3.0", cb05: null, cvc: "15918709" },
          { code: "DANC 100", title: "Dance Appreciation", units: "3.0", cb05: "A", cvc: "1076153" },
          { code: "DANC 101", title: "History of Dance", units: "3.0", cb05: "A", cvc: "1049418" },
          { code: "ENGL C1002", title: "Introduction to Literature", units: "3.0", cb05: null, cvc: "16006170" },
          { code: "ENGL 106", title: "Introduction to Linguistics", units: "3.0", cb05: null, cvc: "1049306" },
          {
            code: "ENGL 221A",
            title: "Literature in the Bible: Hebrew Scriptures",
            units: "3.0",
            cb05: "A",
            cvc: "1049475",
          },
          {
            code: "ENGL 221B",
            title: "Literature in the Bible: Christian Scriptures",
            units: "3.0",
            cb05: null,
            cvc: "1049476",
          },
          { code: "ENGL 222", title: "Children's Literature", units: "3.0", cb05: "A", cvc: "1083819" },
          { code: "ENGL 223", title: "Chicana/Chicano Literature", units: "3.0", cb05: null, cvc: "1063552" },
          { code: "ENGL 224", title: "Native American Literature", units: "3.0", cb05: "A", cvc: "1840351" },
          { code: "ENGL 225", title: "Mexican Literature in Translation", units: "3.0", cb05: null, cvc: "1083580" },
          { code: "ENGL 226", title: "African-American Literature", units: "3.0", cb05: null, cvc: "1073119" },
          { code: "ENGL 227", title: "Modern and Contemporary Literature", units: "3.0", cb05: null, cvc: "1049434" },
          { code: "ENGL 228", title: "Shakespeare's Plays", units: "3.0", cb05: "A", cvc: "1049284" },
          { code: "ENGL 230A", title: "Introduction to American Literature", units: "3.0", cb05: "A", cvc: "1049436" },
          { code: "ENGL 230B", title: "Introduction to American Literature", units: "3.0", cb05: null, cvc: "1052200" },
          { code: "ENGL 231", title: "Literature and Film", units: "3.0", cb05: "A", cvc: "10655842" },
          { code: "ENGL 232", title: "Readings In Poetry", units: "3.0", cb05: null, cvc: "1049431" },
          { code: "ENGL 233", title: "Readings in the Novel", units: "3.0", cb05: null, cvc: "1049432" },
          { code: "ENGL 234", title: "Readings in Short Fiction", units: "3.0", cb05: "A", cvc: "1052190" },
          { code: "ENGL 235", title: "Readings in the Drama", units: "3.0", cb05: null, cvc: "1049433" },
          { code: "ENGL 236", title: "Studies in Women's Literature", units: "3.0", cb05: "A", cvc: "1049444" },
          { code: "ENGL 237", title: "Asian American Literature", units: "3.0", cb05: null, cvc: "1073163" },
          { code: "ENGL 242", title: "Writing Poetry#", units: "3.0", cb05: null, cvc: "15904966" },
          { code: "ENGL 243", title: "Playwriting#", units: "3.0", cb05: "A", cvc: "15583070" },
          { code: "ENGL 244", title: "Writing Short Fiction#", units: "3.0", cb05: null, cvc: "15886414" },
          { code: "ENGL 245", title: "World Mythology as Literature", units: "3.0", cb05: null, cvc: "1086408" },
          {
            code: "ENGL 246A",
            title: "Survey of British Literature A: Anglo-Saxon to 18th Century",
            units: "3.0",
            cb05: "A",
            cvc: "1049285",
          },
          {
            code: "ENGL 246B",
            title: "Survey of English Literature B: Romantics to the Present",
            units: "3.0",
            cb05: null,
            cvc: "1049435",
          },
          { code: "ENGL 247", title: "Writing Creative Nonfiction#", units: "3.0", cb05: null, cvc: "15590513" },
          { code: "ENGL 248A", title: "Masterpieces of World Literature", units: "3.0", cb05: "A", cvc: "1049408" },
          { code: "ENGL 248B", title: "Masterpieces of World Literature", units: "3.0", cb05: null, cvc: "1049409" },
          { code: "ENGL 249", title: "LGBT Literature", units: "3.0", cb05: null, cvc: "10655843" },
          {
            code: "ENGL 251",
            title: "Readings in Comics and Graphic Literature#",
            units: "3.0",
            cb05: null,
            cvc: "16006213",
          },
          { code: "ENGL 257", title: "Readings in Creative Nonfiction", units: "3.0", cb05: null, cvc: "12881453" },
          { code: "FILM 159", title: "World Film", units: "3.0", cb05: "A", cvc: "1049460" },
          { code: "FREN 101", title: "Elementary French#", units: "5.0", cb05: "A", cvc: "1052202" },
          { code: "FREN 102", title: "Elementary French#", units: "5.0", cb05: null, cvc: "1052203" },
          { code: "FREN 201", title: "Intermediate French", units: "5.0", cb05: null, cvc: "1052204" },
          { code: "FREN 202", title: "Intermediate French", units: "4.0", cb05: null, cvc: "1052205" },
          {
            code: "FREN 203",
            title: "Intermediate French Advanced Level I#",
            units: "4.0",
            cb05: null,
            cvc: "1052206",
          },
          { code: "FREN 281", title: "Beginning Conversational French", units: "3.0", cb05: null, cvc: "1083588" },
          { code: "FREN 282", title: "Intermediate Conversational French", units: "3.0", cb05: null, cvc: "1433006" },
          { code: "FREN 283", title: "Advanced Conversational French", units: "3.0", cb05: null, cvc: "1433007" },
          { code: "FREN 285", title: "Romance Linguistics (cross-listed)", units: "3.0", cb05: null, cvc: "1433008" },
          { code: "GERM 101", title: "Elementary German#", units: "5.0", cb05: "A", cvc: "1052207" },
          { code: "GERM 102", title: "Elementary German", units: "5.0", cb05: null, cvc: "1052208" },
          { code: "GERM 201", title: "Intermediate German", units: "4.0", cb05: null, cvc: "1049450" },
          { code: "GERM 202", title: "Intermediate German", units: "4.0", cb05: null, cvc: "1049451" },
          { code: "HUM 102", title: "The Arab, The Muslim, and The West", units: "3.0", cb05: "A", cvc: "12881085" },
          {
            code: "HUM 108",
            title: "Black Images in Popular Culture (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1433015",
          },
          {
            code: "HUM 109",
            title: "Gender and Sexuality In Art (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1433016",
          },
          {
            code: "HUM 125",
            title: "Introduction to Visual and Cultural Studies (cross-listed)",
            units: "3.0",
            cb05: "B",
            cvc: "2138961",
          },
          {
            code: "JAMS 151",
            title: "Motion Pictures, Radio, and Television#",
            units: "3.0",
            cb05: "B",
            cvc: "15583418",
          },
          { code: "JAMS 152", title: "Introduction to Broadcasting#", units: "3.0", cb05: "B", cvc: "15583419" },
          { code: "JAPN 101", title: "Elementary Japanese#", units: "5.0", cb05: "A", cvc: "1052193" },
          { code: "JAPN 102", title: "Elementary Japanese", units: "5.0", cb05: null, cvc: "1052194" },
          { code: "JAPN 201", title: "Intermediate Japanese#", units: "5.0", cb05: null, cvc: "1052195" },
          { code: "JAPN 202", title: "Intermediate Japanese#", units: "4.0", cb05: null, cvc: "1052196" },
          { code: "KOR 101", title: "Elementary Korean I#", units: "5.0", cb05: "A", cvc: "15580044" },
          { code: "KOR 102", title: "Elementary Korean II#", units: "5.0", cb05: null, cvc: "15580041" },
          { code: "MUS 100", title: "Music Appreciation", units: "3.0", cb05: "A", cvc: "1049463" },
          { code: "MUS 101", title: "Introduction to World Music", units: "3.0", cb05: null, cvc: "1049392" },
          { code: "MUS 104B", title: "History of Rock Music", units: "3.0", cb05: "A", cvc: "1073130" },
          { code: "MUS 105", title: "Music Fundamentals", units: "3.0", cb05: "A", cvc: "1049462" },
          { code: "MUS 180", title: "Music Theory/Musicianship I", units: "4.0", cb05: "A", cvc: "1073133" },
          {
            code: "NAIS 120",
            title: "Introduction to Native American Music#",
            units: "3.0",
            cb05: null,
            cvc: "15977474",
          },
          { code: "PHIL 100", title: "Introduction to Philosophy", units: "3.0", cb05: "A", cvc: "1048921" },
          { code: "PHIL 102", title: "Introduction to Ethics", units: "3.0", cb05: "A", cvc: "1049467" },
          {
            code: "PHIL 104",
            title: "Philosophy of Cultural Diversity: Challenge and Change",
            units: "3.0",
            cb05: "A",
            cvc: "1118053",
          },
          {
            code: "PHIL 109",
            title: "Philosophy of the Body, Feminism, and Gender (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "1049294",
          },
          { code: "PHIL 130", title: "History of Ancient Philosophy", units: "3.0", cb05: "A", cvc: "1069929" },
          { code: "PHIL 140", title: "History of Modern Philosophy", units: "3.0", cb05: null, cvc: "1069930" },
          { code: "PHIL 200", title: "World Religions", units: "3.0", cb05: "A", cvc: "1052215" },
          { code: "PHIL 201", title: "Contemporary Philosophy", units: "3.0", cb05: null, cvc: "1433082" },
          { code: "PHIL 203", title: "Philosophy of Religion", units: "3.0", cb05: "A", cvc: "1840378" },
          {
            code: "PHIL 204",
            title: "Philosophy of the Bible I (Hebrew Scriptures)",
            units: "3.0",
            cb05: null,
            cvc: "1052216",
          },
          { code: "PHIL 206", title: "Philosophy of The Bible", units: "3.0", cb05: null, cvc: "1052217" },
          { code: "PHOT 100", title: "Introductory Photography#", units: "3.0", cb05: "A", cvc: "1062822" },
          { code: "PHOT 150", title: "Photography and Society", units: "3.0", cb05: "A", cvc: "1433087" },
          { code: "PHOT 160", title: "History of Photography", units: "3.0", cb05: "A", cvc: "1073162" },
          { code: "POLS 240", title: "Introduction to Political Theory*", units: "3.0", cb05: null, cvc: "16006200" },
          { code: "SPAN 101", title: "Elementary Spanish#", units: "5.0", cb05: "A", cvc: "1049316" },
          { code: "SPAN 102", title: "Elementary Spanish", units: "5.0", cb05: "A", cvc: "1049318" },
          {
            code: "SPAN 111",
            title: "Elementary Spanish for Spanish Speakers#",
            units: "5.0",
            cb05: "A",
            cvc: "1049315",
          },
          {
            code: "SPAN 112",
            title: "Elementary Spanish for Spanish Speakers",
            units: "5.0",
            cb05: null,
            cvc: "1049317",
          },
          { code: "SPAN 201", title: "Intermediate Spanish", units: "5.0", cb05: "A", cvc: "1049319" },
          { code: "SPAN 202", title: "Intermediate Spanish", units: "4.0", cb05: null, cvc: "1048933" },
          { code: "SPAN 210", title: "Highlights of Hispanic Culture", units: "3.0", cb05: null, cvc: "1085562" },
          {
            code: "SPAN 245",
            title: "Introduction to Chicano/Mexican American Culture",
            units: "3.0",
            cb05: "A",
            cvc: "1049440",
          },
          { code: "SPAN 260", title: "Frida Kahlo And Mexican Muralists", units: "3.0", cb05: null, cvc: "4181680" },
          { code: "SPAN 285", title: "Romance Linguistics (cross-listed)", units: "3.0", cb05: null, cvc: "1840383" },
          { code: "TH 101", title: "Introduction to the Theatre", units: "3.0", cb05: "A", cvc: "1049482" },
          { code: "TH 102", title: "History of the Classical Theatre", units: "3.0", cb05: "A", cvc: "1078088" },
          { code: "TH 103", title: "History of the Modern Theatre", units: "3.0", cb05: null, cvc: "1073174" },
          {
            code: "TH 104",
            title: "History and Appreciation of Musical Theatre",
            units: "3.0",
            cb05: null,
            cvc: "1840301",
          },
          { code: "TH 110", title: "Fundamentals of Acting#", units: "3.5", cb05: "A", cvc: "1049480" },
          {
            code: "TH 150",
            title: "Appreciation and History of the Motion Picture",
            units: "3.0",
            cb05: "A",
            cvc: "1049461",
          },
          { code: "WGS 102", title: "Women and Religion", units: "3.0", cb05: "A", cvc: "10655972" },
          {
            code: "WGS 109",
            title: "Philosophy of the Body, Feminism, and Gender (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "10655976",
          },
          {
            code: "WMT 126",
            title: "History of Furniture Design (cross-listed)",
            units: "3.0",
            cb05: "B",
            cvc: "15842777",
          },
        ],
        "Area 4": [
          {
            code: "AFRS 100",
            title: "Introduction to Black/Africana Studies*",
            units: "3.0",
            cb05: "A",
            cvc: "15580040",
          },
          {
            code: "AFRS 101",
            title: "Theories and Methods in Black/Africana Studies",
            units: "3.0",
            cb05: null,
            cvc: "15580043",
          },
          {
            code: "AFRS 103",
            title: "The History of the Black World I: From Ancient Africa to 1888",
            units: "3.0",
            cb05: null,
            cvc: "15918641",
          },
          {
            code: "AFRS 104",
            title: "The History of the Black World II: From 1888 to the Present*",
            units: "3.0",
            cb05: null,
            cvc: "15977461",
          },
          { code: "AFRS 106", title: "Africana Political Thought*", units: "3.0", cb05: null, cvc: "15977462" },
          {
            code: "AFRS 107",
            title: "Africana Womanism and Black Feminism: A Comparative Analysis",
            units: "3.0",
            cb05: "A",
            cvc: "15842962",
          },
          {
            code: "AFRS 108",
            title: "Black Politics: Social and Racial Justice Movements*",
            units: "3.0",
            cb05: "A",
            cvc: "15580046",
          },
          { code: "AFRS 113", title: "Introduction to Ethnic Studies", units: "3.0", cb05: "A", cvc: "15975514" },
          { code: "AFRS 220", title: "African Gender Systems*", units: "3.0", cb05: null, cvc: "15977466" },
          { code: "AFRS 225", title: "African American Ebonics#", units: "3.0", cb05: null, cvc: "15977469" },
          {
            code: "AJ 101",
            title: "Introduction to Administration of Justice#",
            units: "3.0",
            cb05: "A",
            cvc: "1063559",
          },
          { code: "ANTH 100", title: "Cultural Anthropology", units: "3.0", cb05: "A", cvc: "1048896" },
          { code: "ANTH 120", title: "Introduction to Archaeology", units: "3.0", cb05: "A", cvc: "1048897" },
          { code: "ANTH 170", title: "Introduction to Language and Culture", units: "3.0", cb05: "A", cvc: "1073101" },
          { code: "ANTH 200", title: "Native Peoples of North America", units: "3.0", cb05: null, cvc: "1049441" },
          {
            code: "ANTH 202",
            title: "The Maya, Inca and Aztecs: Ancient Civilizations of the Americas",
            units: "3.0",
            cb05: null,
            cvc: "1840455",
          },
          {
            code: "ANTH 203",
            title: "The Anthropology of Magic, Witchcraft, and Religion",
            units: "3.0",
            cb05: null,
            cvc: "1049443",
          },
          {
            code: "ANTH 205",
            title: "The Anthropology of Sexuality and Gender* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "1083577",
          },
          { code: "ANTH 206", title: "The Anthropology of Death and Dying", units: "3.0", cb05: null, cvc: "4181678" },
          { code: "ASL 220", title: "Deaf Culture*", units: "3.0", cb05: "A", cvc: "1083582" },
          { code: "BA 100", title: "Fundamentals of Business#", units: "3.0", cb05: "A", cvc: "1049278" },
          { code: "BA 101", title: "International Business#", units: "3.0", cb05: "A", cvc: "1117847" },
          {
            code: "BA 208",
            title: "Leadership for Women in Business (cross-listed)#",
            units: "3.0",
            cb05: "A",
            cvc: "1432928",
          },
          {
            code: "CDEC 111",
            title: "Principles and Practices in Early Childhood Education#",
            units: "3.0",
            cb05: "A",
            cvc: "1062751",
          },
          { code: "CDEV C1000", title: "Child Growth and Development", units: "3.0", cb05: null, cvc: "16006157" },
          { code: "COMM 110", title: "Intercultural Communication", units: "3.0", cb05: "A", cvc: "10655800" },
          {
            code: "COMM 115",
            title: "Gender, Communication, and the Digital Revolution",
            units: "3.0",
            cb05: "A",
            cvc: "10655801",
          },
          { code: "COMM C1004", title: "Interpersonal Communication*", units: "3.0", cb05: null, cvc: "16006182" },
          { code: "COUN 150", title: "Dynamics of Leadership#", units: "3.0", cb05: null, cvc: "1432960" },
          { code: "COUN 200", title: "Success in College and Career*#", units: "3.0", cb05: "A", cvc: "1086462" },
          {
            code: "COUN 205",
            title: "Valuing Identity and Cultural Diversity#",
            units: "3.0",
            cb05: "A",
            cvc: "15918742",
          },
          {
            code: "CS 100",
            title: "Introduction to Chicana/o and Latina/o Studies*",
            units: "3.0",
            cb05: "B",
            cvc: "15842778",
          },
          { code: "CS 101", title: "Introduction to Social Justice", units: "3.0", cb05: "B", cvc: "12881450" },
          { code: "CS 102", title: "La Chicana#", units: "3.0", cb05: null, cvc: "15977463" },
          {
            code: "CS 108",
            title: "History of Mexican and Latino Americans in the United States* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "12881451",
          },
          { code: "ECON 101", title: "Economic Issues and Policy", units: "3.0", cb05: "A", cvc: "1049425" },
          {
            code: "ECON 102",
            title: "Women in the Global Economy (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1049445",
          },
          { code: "ECON C2001", title: "Principles of Microeconomics", units: "3.0", cb05: null, cvc: "16006164" },
          { code: "ECON C2002", title: "Principles of Macroeconomics", units: "3.0", cb05: null, cvc: "16006166" },
          { code: "EDEL 210", title: "Disability and American Education", units: "3.0", cb05: null, cvc: "15977467" },
          {
            code: "EDEL 215",
            title: "Philosophy of Education (cross-listed)",
            units: "3.0",
            cb05: "B",
            cvc: "15880944",
          },
          { code: "ENVS 200", title: "Environmental Policy", units: "3.0", cb05: null, cvc: "1052201" },
          {
            code: "ETHN 105",
            title: "Gender Studies and the Chicana/Latina Experience* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "14925352",
          },
          {
            code: "ETHN 135",
            title: "Ethnic Studies, Place, and Social Justice* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "14928673",
          },
          {
            code: "ETHN 210",
            title: "Race and Ethnic Relations in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "12881083",
          },
          {
            code: "ETHN 262",
            title: "The Psychology of Oppression* (cross-listed)%",
            units: "3.0",
            cb05: null,
            cvc: "14928666",
          },
          {
            code: "ETHN 280",
            title: "Race, Gender and Sexual Identity in American Politics* (cross-listed)%",
            units: "3.0",
            cb05: null,
            cvc: "14925353",
          },
          {
            code: "ETHN 281",
            title: "Race, Ethnicity, and Latinx Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "15842784",
          },
          {
            code: "ETHN 282",
            title: "Race, Ethnicity, and Black Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "15842782",
          },
          { code: "FIN 125", title: "Personal Finance#", units: "3.0", cb05: "A", cvc: "1073120" },
          { code: "GEOG 102", title: "Cultural Geography", units: "3.0", cb05: "A", cvc: "1069970" },
          { code: "GEOG 105", title: "World Regional Geography", units: "3.0", cb05: "A", cvc: "1073102" },
          {
            code: "GEOG 135",
            title: "Ethnic Studies, Place, and Social Justice* (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "14928672",
          },
          { code: "GEOG 140", title: "California Geography", units: "3.0", cb05: null, cvc: "1086641" },
          {
            code: "HED 103",
            title: "Women, Their Bodies and Health* (cross-listed)#",
            units: "3.0",
            cb05: "A",
            cvc: "1083586",
          },
          { code: "HIST 110", title: "African-American History", units: "3.0", cb05: "A", cvc: "1049270" },
          { code: "HIST 120", title: "History of California", units: "3.0", cb05: "A", cvc: "1078192" },
          { code: "HIST 204", title: "Women in American History", units: "3.0", cb05: null, cvc: "1840500" },
          {
            code: "HIST 210",
            title: "History of the United States in the Post World War II Era",
            units: "3.0",
            cb05: null,
            cvc: "1433014",
          },
          { code: "HIST 220", title: "History of the Americas#", units: "3.0", cb05: null, cvc: "1068004" },
          { code: "HIST 221", title: "History of the Americas#", units: "3.0", cb05: null, cvc: "1049453" },
          { code: "HIST 230", title: "History of Mexico", units: "3.0", cb05: "A", cvc: "1049301" },
          { code: "HIST 235", title: "History of Latin America", units: "3.0", cb05: "A", cvc: "1049452" },
          { code: "HIST 241", title: "Western Civilization", units: "3.0", cb05: "A", cvc: "1049296" },
          { code: "HIST 242", title: "Western Civilization", units: "3.0", cb05: null, cvc: "1049297" },
          {
            code: "HIST 245",
            title: "World Civilization from Antiquity to 1500",
            units: "3.0",
            cb05: "A",
            cvc: "1048906",
          },
          {
            code: "HIST 246",
            title: "World Civilization from 1500 to Present",
            units: "3.0",
            cb05: "A",
            cvc: "1048907",
          },
          {
            code: "HIST 250",
            title: "History of England, Great Britain and the Commonwealth",
            units: "3.0",
            cb05: null,
            cvc: "1049305",
          },
          {
            code: "HIST 255",
            title: "History of Russia and the Soviet Union",
            units: "3.0",
            cb05: null,
            cvc: "1059742",
          },
          { code: "HIST 260", title: "Survey of the History of Asia", units: "3.0", cb05: "A", cvc: "1049299" },
          {
            code: "HIST 265",
            title: "Selected Problems in Contemporary Asian History",
            units: "3.0",
            cb05: null,
            cvc: "1049298",
          },
          { code: "HIST 270", title: "Special Topics In History#", units: "3.0", cb05: null, cvc: "15918944" },
          { code: "HIST 275", title: "Global Studies", units: "3.0", cb05: null, cvc: "1117919" },
          { code: "JAMS 100", title: "Mass Communications and Society#", units: "3.0", cb05: "A", cvc: "15842960" },
          { code: "KIN 106", title: "Sport in Society*#", units: "3.0", cb05: null, cvc: "1433022" },
          { code: "KIN 108", title: "Women in Sports* (cross-listed)", units: "3.0", cb05: "A", cvc: "1433023" },
          { code: "KIN 200", title: "Sports Psychology*#", units: "3.0", cb05: null, cvc: "2138963" },
          { code: "KIN 211", title: "Sport Management#", units: "3.0", cb05: "A", cvc: "1433030" },
          {
            code: "NAIS 100",
            title: "Introduction to Native American and Indigenous Studies",
            units: "3.0",
            cb05: null,
            cvc: "15977471",
          },
          {
            code: "NAIS 101",
            title: "Engaging with Native American Communities I*%",
            units: "3.0",
            cb05: null,
            cvc: "15977472",
          },
          {
            code: "NAIS 201",
            title: "Engaging With Native American Communities II%",
            units: "3.0",
            cb05: null,
            cvc: "15977475",
          },
          { code: "PSYC C1000", title: "Introduction to Psychology", units: "3.0", cb05: "A", cvc: "15956674" },
          {
            code: "POLS 110",
            title: "California State and Local Government#",
            units: "3.0",
            cb05: null,
            cvc: "16006197",
          },
          { code: "POLS 210", title: "International Relations", units: "3.0", cb05: null, cvc: "16006191" },
          { code: "POLS 220", title: "Comparative Government", units: "3.0", cb05: null, cvc: "16006188" },
          {
            code: "POLS 230",
            title: "Contemporary Political Issues: Middle East",
            units: "3.0",
            cb05: null,
            cvc: "16006192",
          },
          { code: "POLS 240", title: "Introduction to Political Theory*", units: "3.0", cb05: null, cvc: "16006200" },
          {
            code: "POLS 250",
            title: "Understanding the United Nations: Theory and Practice",
            units: "3.0",
            cb05: null,
            cvc: "16006202",
          },
          { code: "POLS 255", title: "Global Citizenship", units: "3.0", cb05: null, cvc: "16006207" },
          {
            code: "POLS 260",
            title: "Public Policy and the Supreme Court#",
            units: "3.0",
            cb05: null,
            cvc: "16006199",
          },
          {
            code: "POLS 280",
            title: "Race, Gender and Sexual Identity in American Politics",
            units: "3.0",
            cb05: null,
            cvc: "16006206",
          },
          {
            code: "POLS 281",
            title: "Race, Ethnicity, and Latinx Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "16006209",
          },
          {
            code: "POLS 282",
            title: "Race, Ethnicity, and Black Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "16006210",
          },
          { code: "PSYC 150", title: "Personal and Social Adjustment", units: "3.0", cb05: "A", cvc: "1073139" },
          { code: "PSYC 251", title: "Developmental Psychology", units: "3.0", cb05: "A", cvc: "1062833" },
          { code: "PSYC 261", title: "Social Psychology", units: "3.0", cb05: "A", cvc: "1062834" },
          {
            code: "PSYC 262",
            title: "The Psychology of Oppression* (cross-listed)%",
            units: "3.0",
            cb05: "A",
            cvc: "14928668",
          },
          { code: "PSYC 265", title: "Psychology of Gender", units: "3.0", cb05: "A", cvc: "1840502" },
          { code: "PSYC 271", title: "Abnormal Psychology", units: "3.0", cb05: "A", cvc: "1063569" },
          { code: "PSYC 275", title: "Cultural Psychology", units: "3.0", cb05: "A", cvc: "12801674" },
          { code: "PSYC 276", title: "Forensic Psychology#", units: "3.0", cb05: "A", cvc: "15590512" },
          { code: "PSYC 278", title: "Psychology of Wellness*#", units: "3.0", cb05: "A", cvc: "14928667" },
          {
            code: "READ 101",
            title: "Literacy and Learning Strategies for College Success*#",
            units: "3.0",
            cb05: "A",
            cvc: "10655942",
          },
          { code: "SLP 105", title: "Speech and Language Development#", units: "3.0", cb05: "A", cvc: "2138985" },
          { code: "SOC 110", title: "Marriage and the Family*", units: "3.0", cb05: "A", cvc: "1049479" },
          { code: "SOC 120", title: "Introduction to Human Sexuality*", units: "3.0", cb05: "A", cvc: "1049404" },
          { code: "SOC 201", title: "Social Problems", units: "3.0", cb05: "A", cvc: "1048931" },
          { code: "SOC 202", title: "Gender and Society", units: "3.0", cb05: "A", cvc: "1049478" },
          {
            code: "SOC 205",
            title: "Introduction to Social Research Methods",
            units: "3.0",
            cb05: "A",
            cvc: "1049477",
          },
          {
            code: "SOC 210",
            title: "Race and Ethnic Relations in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1049438",
          },
          {
            code: "SOC 215",
            title: "Sociology of Cultural Diversity: Challenge and Change",
            units: "3.0",
            cb05: null,
            cvc: "1049439",
          },
          { code: "SOC 230", title: "Juvenile Delinquency#", units: "3.0", cb05: null, cvc: "1118087" },
          { code: "SOCI C1000", title: "Introductory Sociology Principles", units: "3.0", cb05: null, cvc: "16006193" },
          {
            code: "WGS 101",
            title: "Introduction to Women's and Gender Studies",
            units: "3.0",
            cb05: "A",
            cvc: "10655971",
          },
          {
            code: "WGS 103",
            title: "Women, Their Bodies and Health* (cross-listed)#",
            units: "3.0",
            cb05: "A",
            cvc: "10655973",
          },
          {
            code: "WGS 105",
            title: "Gender Studies and the Chicana/Latina Experience* (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "4181682",
          },
          {
            code: "WGS 107",
            title: "Men and Masculinities: Constructing Manhood in America",
            units: "3.0",
            cb05: null,
            cvc: "10655974",
          },
          { code: "WGS 108", title: "Women in Sports* (cross-listed)", units: "3.0", cb05: "A", cvc: "10655975" },
          { code: "WGS 140", title: "Introduction to LGBT Studies", units: "3.0", cb05: "A", cvc: "12801676" },
          {
            code: "WGS 204",
            title: "Women in American History (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "10655980",
          },
          {
            code: "WGS 205",
            title: "The Anthropology of Sexuality and Gender* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "10655981",
          },
          {
            code: "WGS 206",
            title: "Women in the Global Economy (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "10655982",
          },
          {
            code: "WGS 208",
            title: "Leadership for Women in Business (cross-listed)#",
            units: "3.0",
            cb05: "A",
            cvc: "15583068",
          },
          { code: "WGS 209", title: "Gender and Science", units: "3.0", cb05: null, cvc: "4181683" },
          {
            code: "WGS 250",
            title: "Foundations of Feminist, Gender, and Queer Theories",
            units: "3.0",
            cb05: "A",
            cvc: "4181684",
          },
          { code: "VCS 100", title: "The Art of Being Human", units: "3.0", cb05: null, cvc: "16006204" },
        ],
        "Area 5": [
          {
            code: "A&P 120",
            title: "Introduction to Human Anatomy and Physiology",
            units: "4.0",
            cb05: "A",
            cvc: "1618293",
          },
          { code: "A&P 150", title: "Introduction to Human Anatomy", units: "4.0", cb05: "A", cvc: "1673358" },
          { code: "A&P 151", title: "Introduction to Human Physiology", units: "4.0", cb05: "A", cvc: "1673360" },
          { code: "A&P 200", title: "Human Anatomy", units: "5.0", cb05: null, cvc: "2139029" },
          { code: "A&P 201", title: "Human Physiology", units: "5.0", cb05: null, cvc: "1673361" },
          {
            code: "ANTH 110",
            title: "Introduction to Forensic Anthropology#",
            units: "3.0",
            cb05: "A",
            cvc: "2139033",
          },
          { code: "ANTH 115", title: "Physical Anthropology", units: "3.0", cb05: "A", cvc: "1048898" },
          {
            code: "ANTH 115L",
            title: "Introduction to Physical Anthropology Lab",
            units: "1.0",
            cb05: "A",
            cvc: "1078173",
          },
          {
            code: "ASTR 102",
            title: "Introductory Astronomy: Stars and the Universe",
            units: "3.0",
            cb05: "A",
            cvc: "1049470",
          },
          {
            code: "ASTR 103",
            title: "Introductory Astronomy: The Solar System",
            units: "3.0",
            cb05: "A",
            cvc: "1073164",
          },
          { code: "ASTR 104", title: "Life in the Universe", units: "3.0", cb05: "A", cvc: "1432896" },
          { code: "ASTR 105L", title: "Observational Astronomy", units: "1.0", cb05: "A", cvc: "1067999" },
          { code: "ASTR 106", title: "History of Astronomy", units: "3.0", cb05: null, cvc: "1049469" },
          { code: "BIOL 105", title: "Humans and the Environment", units: "3.0", cb05: "A", cvc: "1049288" },
          { code: "BIOL 110", title: "California Animals and Plants#", units: "3.0", cb05: null, cvc: "1073108" },
          { code: "BIOL 115", title: "Marine Biology", units: "3.0", cb05: "A", cvc: "1069966" },
          { code: "BIOL 120", title: "Introduction To Biological Science", units: "4.0", cb05: "A", cvc: "1049277" },
          { code: "BIOL 200", title: "Principles of Biology", units: "5.0", cb05: "A", cvc: "1049276" },
          { code: "BIOL 201", title: "Principles of Biology", units: "5.0", cb05: "A", cvc: "1049275" },
          { code: "BOT 120", title: "Introduction To Plant Science", units: "4.0", cb05: null, cvc: "1049401" },
          { code: "BTEC 120", title: "Introduction to Biotechnology", units: "4.0", cb05: "A", cvc: "14928670" },
          { code: "CHEM 100", title: "Introductory Chemistry", units: "4.0", cb05: "A", cvc: "1049407" },
          { code: "CHEM 101", title: "Chemistry in Society", units: "3.0", cb05: "A", cvc: "15580048" },
          { code: "CHEM 101L", title: "Chemistry in Society Lab", units: "1.0", cb05: null, cvc: "15842963" },
          { code: "CHEM 110", title: "Elementary Chemistry", units: "4.0", cb05: "A", cvc: "1067996" },
          { code: "CHEM 111", title: "General Chemistry", units: "5.0", cb05: "A", cvc: "1048902" },
          { code: "CHEM 112", title: "General Chemistry", units: "5.0", cb05: "A", cvc: "1048904" },
          { code: "ESCI 104", title: "Oceanography", units: "3.0", cb05: "A", cvc: "1049449" },
          { code: "ESCI 104L", title: "Oceanography Laboratory", units: "1.0", cb05: "A", cvc: "1069976" },
          { code: "ESCI 106", title: "Weather and Climate", units: "3.0", cb05: null, cvc: "1052187" },
          { code: "ESCI 106L", title: "Weather and Climate Laboratory", units: "1.0", cb05: null, cvc: "12881452" },
          { code: "ESCI 110", title: "Introduction To Earth Science", units: "4.0", cb05: "A", cvc: "1073122" },
          { code: "GEOG 101", title: "Physical Geography", units: "3.0", cb05: "A", cvc: "1049295" },
          { code: "GEOG 101L", title: "Physical Geography Laboratory", units: "1.0", cb05: "A", cvc: "1049447" },
          { code: "GEOG 103", title: "Environmental Geography", units: "3.0", cb05: "A", cvc: "1433009" },
          { code: "GEOG 115", title: "Physical Geography with Laboratory", units: "4.0", cb05: "A", cvc: "14925350" },
          { code: "GEOL 101", title: "Physical Geology", units: "4.0", cb05: "A", cvc: "1049446" },
          { code: "GEOL 102", title: "Physical Geology Lecture", units: "3.0", cb05: "A", cvc: "1082787" },
          { code: "GEOL 102L", title: "Physical Geology Laboratory", units: "1.0", cb05: "A", cvc: "1078188" },
          { code: "GEOL 103", title: "Environmental Geology Lecture", units: "3.0", cb05: null, cvc: "3616852" },
          { code: "GEOL 103L", title: "Environmental Geology Laboratory", units: "1.0", cb05: null, cvc: "3616853" },
          { code: "GEOL 104", title: "Environmental Geology", units: "4.0", cb05: "A", cvc: "14925347" },
          {
            code: "GEOL 105L",
            title: "Introduction to Geoscience Field Methods#",
            units: "1.0",
            cb05: null,
            cvc: "1073165",
          },
          {
            code: "GEOL 106",
            title: "Geology of the Solar System: Planets and Moons",
            units: "3.0",
            cb05: null,
            cvc: "15579530",
          },
          { code: "GEOL 201", title: "Earth History", units: "4.0", cb05: null, cvc: "1049403" },
          { code: "GEOL 207", title: "Paleontology, Life of the Past", units: "4.0", cb05: null, cvc: "1052192" },
          { code: "GEOL 208", title: "The Age of the Dinosaurs", units: "3.0", cb05: null, cvc: "1433011" },
          { code: "GEOL 209", title: "Natural Disasters", units: "3.0", cb05: null, cvc: "1049448" },
          {
            code: "MICR 200",
            title: "Principles and Applications of Microbiology",
            units: "5.0",
            cb05: "A",
            cvc: "1067995",
          },
          { code: "PHYS 100", title: "Elementary Physics", units: "4.0", cb05: "A", cvc: "1049468" },
          { code: "PHYS 101", title: "General Physics", units: "4.0", cb05: "A", cvc: "1052213" },
          { code: "PHYS 102", title: "General Physics", units: "4.0", cb05: "A", cvc: "1052214" },
          { code: "PHYS 201", title: "Engineering Physics", units: "4.0", cb05: "A", cvc: "1048922" },
          { code: "PHYS 202", title: "Engineering Physics", units: "4.0", cb05: "A", cvc: "1048923" },
          { code: "PHYS 203", title: "Engineering Physics", units: "4.0", cb05: "A", cvc: "1048924" },
          { code: "PS 100", title: "Physical Science Of Modern Technology", units: "3.0", cb05: null, cvc: "1118066" },
          {
            code: "PS 112",
            title: "Physical Science for Elementary School Teachers#",
            units: "3.0",
            cb05: "A",
            cvc: "1086415",
          },
          { code: "PSYC 241", title: "Introduction to Psychobiology", units: "3.0", cb05: "A", cvc: "1049308" },
          { code: "ZOOL 120", title: "Introduction to Animal Biology", units: "4.0", cb05: "A", cvc: "1049402" },
        ],
        "Area 6": [
          {
            code: "AFRS 100",
            title: "Introduction to Black/Africana Studies*",
            units: "3.0",
            cb05: "A",
            cvc: "15580040",
          },
          {
            code: "AFRS 104",
            title: "The History of the Black World II: From 1888 to the Present*%",
            units: "3.0",
            cb05: null,
            cvc: "15977461",
          },
          { code: "AFRS 106", title: "Africana Political Thought*%", units: "3.0", cb05: null, cvc: "15977462" },
          {
            code: "AFRS 108",
            title: "Black Politics: Social and Racial Justice Movements*",
            units: "3.0",
            cb05: "A",
            cvc: "15580046",
          },
          { code: "AFRS 215", title: "Hip-Hop as Cultural Expression*#", units: "3.0", cb05: null, cvc: "15977464" },
          { code: "AFRS 220", title: "African Gender Systems*%", units: "3.0", cb05: null, cvc: "15977466" },
          { code: "AFRS 222", title: "African Spirituality*%", units: "3.0", cb05: null, cvc: "15977468" },
          {
            code: "AFRS 230",
            title: "Black Characters in Japanese Anime and Manga*%",
            units: "3.0",
            cb05: null,
            cvc: "15977470",
          },
          {
            code: "ASAM 100",
            title: "Introduction to Asian American Studies: Not Your Model Minority",
            units: "3.0",
            cb05: null,
            cvc: "15977459",
          },
          {
            code: "ASAM 110",
            title: "Expanding America: Asian American History and Experience in the U.S.#",
            units: "3.0",
            cb05: null,
            cvc: "15977460",
          },
          {
            code: "CS 100",
            title: "Introduction to Chicana/o and Latina/o Studies*",
            units: "3.0",
            cb05: "B",
            cvc: "15842778",
          },
          {
            code: "ETHN 105",
            title: "Gender Studies and the Chicana/Latina Experience* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "14925352",
          },
          {
            code: "ETHN 135",
            title: "Ethnic Studies, Place, and Social Justice* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "14928673",
          },
          {
            code: "ETHN 210",
            title: "Race and Ethnic Relations in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "12881083",
          },
          {
            code: "ETHN 262",
            title: "The Psychology of Oppression* (cross-listed)%",
            units: "3.0",
            cb05: null,
            cvc: "14928666",
          },
          {
            code: "ETHN 280",
            title: "Race, Gender and Sexual Identity in American Politics* (cross-listed)%",
            units: "3.0",
            cb05: null,
            cvc: "14925353",
          },
          {
            code: "ETHN 281",
            title: "Race, Ethnicity, and Latinx Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "15842784",
          },
          {
            code: "ETHN 282",
            title: "Race, Ethnicity, and Black Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "15842782",
          },
          {
            code: "GEOG 135",
            title: "Ethnic Studies, Place, and Social Justice* (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "14928672",
          },
          {
            code: "NAIS 101",
            title: "Engaging with Native American Communities I*%",
            units: "3.0",
            cb05: null,
            cvc: "15977472",
          },
          {
            code: "POLS 281",
            title: "Race, Ethnicity, and Latinx Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "16006209",
          },
          {
            code: "POLS 282",
            title: "Race, Ethnicity, and Black Politics in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "16006210",
          },
          {
            code: "PSYC 262",
            title: "The Psychology of Oppression* (cross-listed)%",
            units: "3.0",
            cb05: "A",
            cvc: "14928668",
          },
          {
            code: "SOC 210",
            title: "Race and Ethnic Relations in the U.S.* (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "1049438",
          },
          {
            code: "WGS 105",
            title: "Gender Studies and the Chicana/Latina Experience* (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "4181682",
          },
        ],
        "Area 7": [
          {
            code: "CS 108",
            title: "History of Mexican and Latino Americans in the United States* (cross-listed)",
            units: "3.0",
            cb05: null,
            cvc: "12881451",
          },
          { code: "HIST 101", title: "American History and Constitution", units: "3.0", cb05: null, cvc: "1049300" },
          {
            code: "HIST 108",
            title: "History of Mexican and Latino Americans in the United States (cross-listed)",
            units: "3.0",
            cb05: "A",
            cvc: "12881455",
          },
          { code: "HIST C1001", title: "United States History to 1877", units: "3.0", cb05: null, cvc: "16006183" },
          { code: "HIST C1002", title: "United States History since 1865", units: "3.0", cb05: null, cvc: "16006185" },
          { code: "POLS C1000", title: "American Government and Politics", units: "3.0", cb05: "A", cvc: "15956675" },
          {
            code: "POLS 201",
            title: "Introduction to Political Science and American Government",
            units: "3.0",
            cb05: null,
            cvc: "16006187",
          },
        ],
      },
      zi = [
        {
          id: "start",
          stage: "Before college",
          name: "High school, adult school and noncredit",
          amount: "Before enrolling at Cerritos, and a 188-hour noncredit Pre-Apprenticeship certificate",
          credit: "Construction Trades Pre-Apprenticeship earns credit for all 4 courses",
          cpl: !0,
          what: "The earliest doors into the trade, and tuition-free noncredit courses at Cerritos that prepare a learner for the apprenticeship. Noncredit means tuition-free courses that carry hours, not units.",
          groups: [
            {
              label: "Cerritos courses a partner high school welding pathway maps to",
              rows: [
                {
                  code: "WELD 160",
                  t: "Welding and Metal Fabrication Safety",
                  u: "1 unit",
                  note: "No CPL in MAP; Credit by Exam petition or CCAP",
                },
                {
                  code: "WELD 100",
                  t: "Welding Fundamentals",
                  u: "2.5 units",
                  note: "No CPL in MAP; Credit by Exam petition or CCAP",
                },
              ],
            },
            { label: "Pre-Apprenticeship certificate, 188 hours", codes: Ht },
          ],
          creds: ["Construction Trades Pre-Apprenticeship"],
          points: zn("start").concat(zn("preapp")),
          missing: [
            "Cerritos's current list of high school, adult school and ROP agreements.",
            "The high-school-to-career map says No CPL yet at this step, while the Pre-Apprenticeship record lists Construction Trades Pre-Apprenticeship on all 4 courses.",
            "The course title of AED 36.03 is blank on the record; its reader's note names it Basic Reading Skills for the Building Trades and Construction Industry.",
            "Units for Construction Trades Pre-Apprenticeship (the Credentials list shows 0) and its MAP exhibit ID (not on file).",
            "The Pre-Apprenticeship record is not linked to the certificates or the A.S. in the stackable programs file.",
          ],
        },
        {
          id: "apprenticeship",
          stage: "Apprenticeship",
          name: "Ironworkers Locals 433 and 416",
          amount: "Four years of paid on-the-job training with classroom instruction",
          credit: "15 period credentials earn credit at Cerritos",
          cpl: !0,
          what: "Paid on-the-job training with classroom instruction. A period credential is the record of one apprenticeship period; Cerritos awards course credit for each one.",
          groups: [
            {
              label: "Period credentials and the courses they earn",
              heads: ["Credential", "Courses", "Units", "Credit status"],
              rows: dt
                .filter((e) => e.name.indexOf(", Period ") >= 0)
                .map((e) => ({
                  code: e.name.replace("Ironworker Apprenticeship \u2014 ", ""),
                  t: e.course,
                  u: e.units + " units",
                  note: e.status,
                })),
            },
          ],
          creds: vm,
          points: zn("apprenticeship"),
          missing: [
            "A Structural, Period 1 credential: Structural apprentices' first-period courses link only to Reinforcing, Period 1.",
            "Spring 2027 IWAP sections (Schedule+ listed none when read).",
          ],
        },
        {
          id: "certificates",
          stage: kp,
          name: "Reinforcing or Structural certificate",
          amount: "34 units (Reinforcing) or 38 units (Structural)",
          credit: "Every course has CPL here: up to 34 or 38 units",
          cpl: !0,
          what: "Each certificate is one complete A.S. major option: the core plus its option's courses. Both are Certificates of Achievement read from the 2026\u20132027 catalog.",
          groups: [
            { label: "Reinforcing certificate, 34 units", codes: An },
            { label: "Structural certificate, 38 units", codes: Vn },
          ],
          creds: [
            "Foreman Training",
            "Ironworker Apprenticeship \u2014 Detailing",
            "Ironworker Structural Steel 1",
            "Ironworker Structural Steel 2",
            "Ironworker Welding 3",
            "Ironworker Structural, Architectural and Ornamental 1",
            "Ironworker Architectural 2",
            "Ironworker Architectural 3",
            "Metal Building Erection 1 / Foreman Training",
          ],
          points: zn("certificates"),
          missing: [],
        },
        {
          id: "associate",
          stage: "Associate degree",
          name: "A.S., Apprenticeship: Field Ironworkers",
          amount: "34\u201338 major units; 60 units with general education and electives",
          credit: "Up to 38 of the 34\u201338 major units through CPL",
          cpl: !0,
          what: "The major is a 19-unit core plus the Reinforcing option (15 units) or the Structural option (19 units).",
          groups: [
            { label: "Core, every ironworker, 19 units", codes: Ba },
            { label: "Option 1, Reinforcing, 15 units", codes: Na },
            { label: "Option 2, Structural, 19 units", codes: Da },
          ],
          creds: [],
          points: [Im].concat(zn("associate")),
          missing: [
            "The general education and electives that bring the A.S. to 60 units are not in the A.S. record; the B.S. course map lists them.",
          ],
        },
        {
          id: "bachelor",
          stage: "Bachelor's degree",
          name: "B.S., Field Ironworker Supervisor: years 3 and 4",
          amount: "60 upper-division units, which include the upper-division general education",
          credit: "No CPL yet for these courses; the A.S. credit carries in",
          cpl: !1,
          what: "Upper-division coursework online, for journeyworkers moving into supervision. First cohort Spring 2027.",
          groups: [{ label: "Upper-division major, years 3 to 4, from the live course map", rows: Nr }],
          creds: [],
          points: zn("bachelor"),
          missing: [
            "The live course map does not name terms for years 3 and 4; it lists the 23 courses in the order the regional record schedules them.",
            "The live course map lists 9 units of upper-division general education and does not mark which courses they are.",
          ],
        },
        {
          id: "career",
          stage: "Career",
          name: "Ironworker to supervisor",
          amount: "Centers of Excellence projections, 2024\u20132029",
          credit:
            "1,130 supervisor openings a year in the Los Angeles region, and 680 in Orange County \u2014 1,810 across both",
          cpl: !1,
          what: Tm,
          groups: [],
          creds: [],
          points: zn("career"),
          missing: [
            "Internships and employers recruiting from the program: not on file.",
            "Openings or wages for ironworker supervisors as a narrower title than 47-1011: not on file. The B.S. is crosswalked to the broader first-line construction supervisor occupation.",
            "2025\u20132030 Centers of Excellence demand for these occupations: not on file in the tracker. The public tools page now shows 2025\u20132030; this card uses the 2024\u20132029 export supplied September 16, 2026.",
          ],
        },
      ],
      Fm = An.filter((e) => Vn.indexOf(e) < 0),
      Hm = Vn.filter((e) => An.indexOf(e) < 0),
      yn = (e) => (e.name.indexOf("Pre-Apprenticeship") >= 0 ? Ht.slice() : Pp(e.course)),
      qe = (e) => {
        let t = [],
          n = {};
        return (
          e.forEach((r) =>
            r.forEach((i) => {
              n[i] || ((n[i] = !0), t.push(i));
            }),
          ),
          t
        );
      },
      mn = (e) => {
        let t = [],
          n = [],
          r = [],
          i = {};
        e.forEach((s) => {
          i[s] || ((i[s] = !0), Fm.indexOf(s) >= 0 ? n.push(s) : Hm.indexOf(s) >= 0 ? r.push(s) : t.push(s));
        });
        let o = n.length && r.length ? Math.max(Gn(n), Gn(r)) : Gn(n) + Gn(r);
        return Math.round((Gn(t) + o) * 10) / 10;
      },
      _m = (e) =>
        e === "start"
          ? Ht.slice()
          : e === "apprenticeship"
            ? qe(dt.filter((t) => t.name.indexOf(", Period ") >= 0).map((t) => yn(t)))
            : e === "certificates" || e === "associate"
              ? qe([An, Vn])
              : e === "preapp"
                ? Ht.slice()
                : [],
      Oa = [],
      ut = (e) => {
        let t = Ie[e];
        return {
          code: e,
          act: t ? "course:" + e : "",
          t: t && t.t ? t.t : "Title missing in the record",
          u: t ? t.u : "",
          cpl: !!t && t.x.length > 0,
          clep: !1,
          missing: !1,
        };
      },
      Gi = (e) => (
        Oa.push([(e.code ? e.code + " \xB7 " : "") + e.t, e.u, e.note]),
        {
          code: e.code || e.u,
          act: "card:" + (Oa.length - 1),
          t: e.t,
          u: e.code ? e.u : "",
          cpl: e.note.indexOf("Earns") === 0 || e.note.indexOf("CLEP") === 0,
          clep: !1,
          missing: !1,
        }
      ),
      Np = (e) => ({ ...Gi(e), compact: !0, act: "" }),
      Dp = (e) => ({ code: "Missing", act: "", t: e, u: "", cpl: !1, clep: !1, missing: !0 }),
      Ha = (e) => {
        let t = 0,
          n = "units";
        return (
          e.forEach((r) => {
            let i = Ie[r];
            i && ((t += parseFloat(i.u) || 0), i.u.indexOf("hour") >= 0 && (n = "hours"));
          }),
          (t = Math.round(t * 10) / 10),
          t + " " + (t === 1 && n === "units" ? "unit" : n)
        );
      },
      zm = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"],
      Gm = [
        ["IWAP 40.07", "IWAP 40.50"],
        ["IWAP 40.21", "IWAP 41.06"],
        ["IWAP 40.09", "IWAP 40.22"],
        ["IWAP 40.10", "IWAP 40.63"],
        ["IWAP 40.11", "IWAP 40.05"],
        ["IWAP 40.60", "IWAP 41.05"],
        ["IWAP 40.56", "IWAP 40.61"],
        ["IWAP 41.04", "IWAP 40.26"],
      ],
      Wp = (e, t) => {
        let n = Ie[e],
          r = 0;
        return (
          n &&
            n.x.forEach((i) => {
              let o = i[0].match(new RegExp(t + ", Period ([0-9])"));
              o && (r = parseInt(o[1], 10));
            }),
          r
        );
      },
      de = (e, t, n, r, i, o) => ({
        id: e,
        pill: i || "Required",
        title: t,
        rule: n,
        units: "",
        cards: r,
        seq: !!(o && o.seq),
        ordered: !!(o && o.ordered),
      }),
      Um = [1, 2, 3, 4, 5, 6, 7, 8].map((e) => {
        let t = An.filter((n) => Wp(n, "Reinforcing") === e);
        return de(
          "rp" + e,
          "Reinforcing, Period " + e,
          Ha(t),
          t.map((n) => ut(n)),
          "Period",
          { seq: !0 },
        );
      }),
      jm = [1, 2, 3, 4, 5, 6, 7, 8].map((e) => {
        let t = Vn.filter((n) => Wp(n, "Structural") === e);
        return e === 1
          ? de(
              "sp1",
              "Structural, Period 1",
              "No credential in MAP",
              [Dp("No Structural, Period 1 credential in MAP")],
              "Period",
              { seq: !0 },
            )
          : de(
              "sp" + e,
              "Structural, Period " + e,
              Ha(t),
              t.map((n) => ut(n)),
              "Period",
              { seq: !0 },
            );
      }),
      Vm = (e) => ({ code: e.code, act: "", t: e.t, u: e.u, cpl: !1, clep: !1, missing: !1 }),
      $m = (e) => e.reduce((t, n) => t + (parseFloat(n.u) || 0), 0),
      Bc = de(
        "umaj",
        "Upper-division major, years 3 to 4",
        "All of these \xB7 " + Nr.length + " courses \xB7 " + $m(Nr) + " units",
        Nr.map((e) => Vm(e)),
      ),
      Nc = {
        ...de("ugd", "Upper-division general education, within years 3 to 4", "At least 9 units, inside the 60", [
          Np({ code: "Upper-division general education", t: "", u: "9 units", note: "" }),
        ]),
        note: "Title 5, effective August 2025, requires at least 9 units of upper-division general education inside the bachelor's at least 40 upper-division units, taken alongside the major. The live course map does not mark which of its courses they are, so these 9 units are already counted in the 60.",
      },
      O2 = de(
        "lge",
        "Local general education pattern",
        "All of these \xB7 24 units. Required before admission to the upper division.",
        Ft.map((e) => Np(e)),
      ),
      Qm = Gm.map((e, t) =>
        de(
          "ss" + (t + 1),
          "Semester " + (t + 1) + " (" + zm[t] + " Period)",
          "All of these \xB7 " + Ha(e),
          e.map((n) => ut(n)),
          "Required",
          { seq: !0 },
        ),
      ),
      Un = {
        start: ["colhs", "preapp"],
        apprenticeship: ["ra", "sa"],
        certificates: ["reinf", "struct"],
        associate: ["as"],
        bachelor: ["bsup"],
        career: [],
      },
      Ma = {};
    Object.keys(Un).forEach((e) =>
      Un[e].forEach((t) => {
        Ma[t] = e;
      }),
    );
    var lt = (e, t, n, r, i, o) => ({ code: t, act: "prog:" + e, t: r, u: n, cpl: i, clep: o, missing: !1 }),
      Ui = {
        colhs: lt("colhs", "Columbus High", "2 courses", "Welding pathway, Downey Unified", !1, !1),
        preapp: lt("preapp", "24102", "188 hours", "Pre-Apprenticeship", !0, !1),
        ra: lt("ra", "Reinforcing", "8 periods", "Ironworker apprenticeship, Reinforcing track", !0, !1),
        sa: lt("sa", "Structural", "7 periods", "Ironworker apprenticeship, Structural track", !0, !1),
        reinf: lt("reinf", "36002", "34 units", "Apprenticeship: Field Ironworkers Reinforcing", !0, !1),
        struct: lt("struct", "36003", "38 units", "Apprenticeship: Field Ironworkers Structural", !0, !1),
        as: lt("as", "42158", "34\u201338 units", "Apprenticeship: Field Ironworkers", !0, !1),
        cge: lt("cge", "Local general education pattern", "24 units", "", !0, !1),
        bsup: lt("bsup", "B.S.", "60 units", "Field Ironworker Supervisor, years 3 and 4", !1, !1),
        bs: lt("bs", "B.S.", "120 units", "Field Ironworker Supervisor, course map", !0, !1),
        ladder: lt("ladder", "Map", "7 steps", "Field Ironworkers, high school to career", !1, !1),
      },
      ji = { as: "42158", reinf: "36002", struct: "36003", preapp: "24102" },
      Ec = (e) =>
        ji[e]
          ? rp + "/record/" + ji[e]
          : rp + "/pathway/" + (e === "ladder" ? "cerritos-ironworker-ladder" : "cerritos-field-ironworker-bs"),
      Km = {
        id: "ge",
        stage: "Local general education pattern",
        name: "Local general education pattern",
        amount: "24 units",
        credit: "12 units can be met by CLEP exams",
        cpl: !0,
        what: "CLEP is a College Board exam program: a passing score of 50 earns at least 3 semester units in the area shown, under the state's systemwide chart.",
        groups: [
          { label: "Local general education pattern areas", heads: ["Area", "Title", "Units", "CPL"], rows: Ft },
        ],
        creds: [],
        points: [
          {
            t: "A completed local general education pattern (24 units) is required before admission to the upper division.",
            s: "data",
          },
          { t: "Every area marked CLEP has exams carrying systemwide GE credit (ESLEI 24-35).", s: "data" },
        ],
        missing: ["Western Civilization I and II can count toward Area 3 or Area 4, but one exam meets only one area."],
      },
      Te = (e) => (e === "ge" ? Km : zi.filter((t) => t.id === e)[0]),
      Ic =
        "The live page's By term view says No published map found yet: the weekly census found no published term-by-term program map on Cerritos College's site (census run census-20261018T140721Z-s3of4).",
      Rr = {
        as: "Term layout: missing",
        reinf: "Term layout: missing",
        struct: "Term layout: Semester 1 to 8, in the record",
        preapp: "Term layout: missing",
        bs: "Term layout: the live course map lists years 3 and 4 in the order the regional record schedules them, and does not name the terms; missing for years 1 and 2",
        ladder: "Term layout: missing; a step map",
        colhs: "Term layout: missing",
        ra: "Term layout: Period 1 to 8, from MAP",
        sa: "Term layout: Period 2 to 8, from MAP",
        cge: "Term layout: missing",
        bsup: "Term layout: the live course map lists years 3 and 4 in the order the regional record schedules them, and does not name the terms",
      },
      ct = {
        preapp: {
          credit:
            "Construction Trades Pre-Apprenticeship is listed on all 4 courses; its units show as 0 and no MAP exhibit ID is on file",
          stack: "Not linked to the certificates or the A.S. in the stackable programs file",
          notes: [
            "Term layout: missing. The record has one block, Division/Department Requirements, with all 4 courses required and no terms. " +
              Ic,
          ],
          missing: [
            "The high-school-to-career map says No CPL yet at this step, while the Pre-Apprenticeship record lists Construction Trades Pre-Apprenticeship on all 4 courses.",
            "The course title of AED 36.03 is blank on the record; its reader's note names it Basic Reading Skills for the Building Trades and Construction Industry.",
            "Units for Construction Trades Pre-Apprenticeship (the Credentials list shows 0) and its MAP exhibit ID (not on file).",
            "The Pre-Apprenticeship record is not linked to the certificates or the A.S. in the stackable programs file.",
          ],
          cols: [
            de(
              "aed",
              "Division/Department Requirements",
              "All of these \xB7 " + Ha(Ht),
              Ht.map((e) => ut(e)),
            ),
          ],
        },
        as: {
          credit: Te("associate").credit,
          stack: "Reinforcing or Structural certificate \u2192 this A.S. \u2192 B.S., Field Ironworker Supervisor",
          notes: [
            "Term layout: missing. The catalog record groups the 24 courses by requirement, a core and two options, and places none in a term. The two certificates' maps show the apprenticeship period of each course. " +
              Ic,
          ],
          missing: Te("associate").missing,
          cols: [
            de(
              "core",
              "Core Requirements: Field Ironworkers Essential Classes for Reinforcing and Structural",
              "All of these \xB7 19 units",
              Ba.map((e) => ut(e)),
            ),
            de(
              "o1",
              "Option 1: Reinforcing Program",
              "One of the 2 options \xB7 all of these \xB7 15 units",
              Na.map((e) => ut(e)),
              "Option 1",
            ),
            de(
              "o2",
              "Option 2: Structural Program",
              "One of the 2 options \xB7 all of these \xB7 19 units",
              Da.map((e) => ut(e)),
              "Option 2",
            ),
          ],
        },
        reinf: {
          credit: "Every course has CPL here: up to 34 units",
          stack:
            "This certificate \u2192 A.S., Apprenticeship: Field Ironworkers \u2192 B.S., Field Ironworker Supervisor",
          notes: [
            "Term layout: missing. The catalog record lists all 16 courses flat under Required Courses, with no terms. " +
              Ic,
          ],
          missing: [
            "The catalog record places no Reinforcing course in a term; the apprenticeship step shows each course's period, read from MAP's period credentials.",
          ],
          cols: [
            de(
              "rq",
              "Required Courses",
              "All of these \xB7 34 units",
              An.map((e) => ut(e)),
            ),
          ],
        },
        struct: {
          credit: "Every course has CPL here: up to 38 units",
          stack:
            "This certificate \u2192 A.S., Apprenticeship: Field Ironworkers \u2192 B.S., Field Ironworker Supervisor",
          notes: [
            "Term layout: in the catalog record. The record is written as eight semester blocks, one per apprenticeship period, each all required. The live By term view still says No published map found yet and places 0 courses, so these semester blocks are not drawn there.",
          ],
          missing: [Te("apprenticeship").missing[0]],
          cols: Qm,
        },
        bs: {
          credit: "Up to 38 units through CPL, 12 more general education units by CLEP exam",
          stack:
            "Follows the A.S. and a completed local general education pattern (24 units), which the upper division requires",
          notes: [
            "Term layout: the live CPL Pathways course map lists the 23 upper-division courses in the order the regional record schedules them, and does not name the terms. Years 1 and 2 are the associate degree, which has no published term map. The Reinforcing track totals 120 units and the Structural track 124: the major (34 or 38 units), the local general education pattern (24), electives (2) and the 60 upper-division units.",
          ],
          missing: Te("bachelor").missing.concat(Te("ge").missing),
          cols: [
            de(
              "b1",
              "Core Requirements: Field Ironworkers Essential Classes for Reinforcing and Structural",
              "All of these \xB7 19 units",
              Ba.map((e) => ut(e)),
            ),
            de(
              "b3",
              "Option 1: Reinforcing Program",
              "One of the 2 options \xB7 all of these \xB7 15 units",
              Na.map((e) => ut(e)),
              "Option 1",
            ),
            de(
              "b2",
              "Option 2: Structural Program",
              "One of the 2 options \xB7 all of these \xB7 19 units",
              Da.map((e) => ut(e)),
              "Option 2",
            ),
            de(
              "b4",
              "Local general education pattern, the admission gate",
              "All of these \xB7 24 units",
              Ft.map((e) => Gi(e)),
            ),
            de("b5", "Electives, to the 60-unit associate degree", "2 units, not counted in the totals", [
              Gi({
                code: "",
                t: "Degree-applicable electives (Reinforcing option)",
                u: "2 units",
                note: "Not counted in the unit totals",
              }),
            ]),
            Bc,
            Nc,
          ],
        },
        colhs: {
          credit: Te("start").credit,
          stack: "",
          notes: ["Term layout: missing. The data names two Cerritos courses the pathway maps to and no sequence."],
          missing: Te("start").missing,
          cols: [
            {
              id: "colhs",
              pill: "Maps to",
              title: "Columbus High School welding pathway, Downey Unified",
              rule: "Cerritos courses it maps to",
              units: "",
              cards: (Te("start").groups[0].rows || [])
                .map((e) => Gi(e))
                .concat([Dp("Cerritos's current list of high school, adult school and ROP agreements")]),
            },
          ],
        },
        ra: {
          credit: "8 Reinforcing period credentials earn credit at Cerritos",
          stack: "",
          notes: [
            "Term layout: Period 1 to 8, read from MAP's Reinforcing period credentials. The catalog has no terms for the apprenticeship.",
          ],
          missing: Te("apprenticeship").missing,
          cols: Um,
        },
        sa: {
          credit: "7 Structural period credentials earn credit at Cerritos; there is no Period 1",
          stack: "",
          notes: [
            "Term layout: Period 2 to 8, read from MAP's Structural period credentials. The Structural certificate record's own Semester 1 courses are on the Structural certificate map.",
          ],
          missing: Te("apprenticeship").missing,
          cols: jm,
        },
        cge: {
          credit: Te("ge").credit,
          stack: "",
          notes: ["Term layout: missing. The map lists eight general education areas and no order."],
          missing: Te("ge").missing,
          cols: [
            de(
              "cge",
              "Local general education pattern, the admission gate",
              "24 units",
              Ft.map((e) => Gi(e)),
            ),
          ],
        },
        bsup: {
          credit: Te("bachelor").credit,
          stack:
            "Follows the A.S. and a completed local general education pattern (24 units), which the upper division requires",
          notes: [
            "Term layout: the live CPL Pathways course map lists the 23 upper-division courses, 60 units, in the order the regional record schedules them, and does not name the terms. The 2026\u201327 catalog does not list the degree, so no catalog course page is linked.",
          ],
          missing: Te("bachelor").missing,
          cols: [Bc, Nc],
        },
        ladder: {
          credit: Mc.map((e) => e.stage + ": " + e.cpl).join("; "),
          stack: "",
          notes: ["Term layout: missing. This is a step map: it names seven steps and places no course in a term."],
          missing: [
            "The high-school-to-career map says No CPL yet at this step, while the Pre-Apprenticeship record lists Construction Trades Pre-Apprenticeship on all 4 courses.",
          ],
          cols: [
            {
              id: "ladder",
              pill: "Step map",
              title: "Field Ironworkers, high school to career",
              rule: "Each step leads to the next",
              units: "",
              ordered: !0,
              cards: Mc.map((e, t) => ({
                code: t + 1 + ". " + e.stage,
                act: "lstep:" + e.id,
                t: e.cpl === "No CPL yet" ? e.map : e.map + " \xB7 " + e.cpl,
                u: "",
                cpl: /credit by exam|carries|through CPL|of 34/i.test(e.cpl),
                clep: !1,
                missing: !1,
              })),
            },
          ],
        },
      },
      Vi = {};
    Object.keys(ct).forEach((e) => {
      let t = [];
      (ct[e].cols.forEach((n) =>
        n.cards.forEach((r) => {
          Ie[r.code] && t.push(r.code);
        }),
      ),
        (Vi[e] = qe([t])));
    });
    var Ee = 20,
      ge = 20,
      Je = 20,
      Mr = 10,
      Ym = 90,
      Jm = 80,
      qm = 60,
      Op = (e) => (e >= Jm ? "High" : e >= qm ? "Medium" : "Low"),
      Fp = (e) =>
        e === "preapp"
          ? Ht.slice()
          : e === "as"
            ? qe([Ba, Na, Da])
            : e === "reinf"
              ? An.slice()
              : e === "struct"
                ? Vn.slice()
                : (Vi[e] || []).slice(),
      Fa = (e) =>
        qe([
          Fp(e).filter((t) => {
            let n = Ie[t];
            return !!(n && n.x && n.x.length > 0);
          }),
        ]),
      Hp = (e) => Math.round(mn(Fa(e)) * 10) / 10,
      Xm = (e) => "Up to " + e + (e === 1 ? " unit" : " units"),
      _p = (e) => Un[e] || [],
      Zm = (e) => _p(e).reduce((t, n) => Math.max(t, Hp(n)), 0),
      e2 = (e) => qe(_p(e).map((t) => Fa(t))),
      yp = (e) => {
        let t = Ui[e];
        return (t && (t.t || t.code)) || e;
      },
      t2 = (e) => {
        if (e.kind === "adult") {
          let t = [];
          return (
            e.id.indexOf("inferred-program") >= 0 &&
              t.push(
                "The source labels this an inferred program; this page shows it as Microsoft Office Applications.",
              ),
            e.total || t.push("Hours are not on file in that scan."),
            t.push(
              "This list comes from a preliminary scan, not from a finished Cerritos list of adult school agreements.",
            ),
            t.push(
              "A current list of Cerritos College's own high school, adult school, and regional occupational program agreements is not on file.",
            ),
            t
          );
        }
        return e.id === "as"
          ? [
              "The associate degree record lists only the major (34 to 38 units); the general education and electives that bring it to 60 units appear only on the bachelor's course map.",
              "No published term-by-term map is on file.",
            ]
          : e.id === "reinf"
            ? ["No published term-by-term map is on file; the catalog lists the courses flat, not in terms."]
            : e.id === "struct"
              ? ["There is no Structural, Period 1 credential on file."]
              : e.id === "bs"
                ? [
                    "The live course map does not name terms for years 3 and 4, and no published term-by-term map is on file for years 1 and 2 (the associate degree).",
                    "The live course map lists 9 units of upper-division general education and does not mark which courses they are.",
                    "The 15 general education units by exam may count the same four math exams twice.",
                  ]
                : e.id === "ladder"
                  ? [
                      "Course counts are blank on this course-map row in the Programs list.",
                      "The high-school-to-career map says there is no credit for prior learning yet at start, while the Pre-Apprenticeship record lists a credential on all four courses.",
                      "No published term-by-term map is on file; this is a step map.",
                    ]
                  : e.id === "preapp"
                    ? [
                        "The program is listed in hours, not units, and the related credential's units are not on file.",
                        "The course AED 36.03 has no title on the record.",
                        "The Start step says there is no credit for prior learning yet, while this record lists a credential on all four courses.",
                        "The Pre-Apprenticeship record is not linked in the stackable programs file.",
                        "No published term-by-term map is on file.",
                      ]
                    : [];
      },
      n2 = (e) => {
        if (e.id.indexOf("live-") === 0)
          return {
            name: "Courses",
            pts: 0,
            max: Ee,
            missing: !0,
            note: "The course list for this program is not matched to the college course list in this mock.",
          };
        if (e.kind === "adult")
          return {
            name: "Courses",
            pts: 0,
            max: Ee,
            missing: !0,
            note: "A match to the Cerritos College course list is not on file.",
          };
        if (e.id === "ladder")
          return {
            name: "Courses",
            pts: 0,
            max: Ee,
            note: "This is a step map. Course counts are blank on the Programs list, and it is not a course list to match.",
          };
        let t = Fp(e.id),
          n = t.filter((i) => Ie[i] && Ie[i].t).length,
          r = t.filter((i) => Ie[i] && !Ie[i].t).length;
        return e.id === "preapp"
          ? {
              name: "Courses",
              pts: Math.round((Ee * n) / Ht.length),
              max: Ee,
              note: "Three of the four courses have titles on the college list; AED 36.03 has no title on the record.",
            }
          : e.id === "bs"
            ? {
                name: "Courses",
                pts: Ee,
                max: Ee,
                note: "All 47 course rows have a code, a title and units: the 24 lower-division courses match the college course list, and the 23 upper-division courses are the live course map's list, in the same order.",
              }
            : e.courses !== null && n === e.courses && r === 0
              ? {
                  name: "Courses",
                  pts: Ee,
                  max: Ee,
                  note: "All " + e.courses + " courses on the record match the college course list and have a title.",
                }
              : t.length
                ? {
                    name: "Courses",
                    pts: Math.round((Ee * n) / Math.max(t.length, 1)),
                    max: Ee,
                    note: n + " of " + t.length + " listed courses match the college course list and have a title.",
                  }
                : {
                    name: "Courses",
                    pts: 0,
                    max: Ee,
                    missing: !0,
                    note: "A course list to match against the college catalog is not on file.",
                  };
      },
      zp = (e) =>
        e.id.indexOf("live-") === 0
          ? e.total
            ? {
                name: "Units or hours",
                pts: 16,
                max: ge,
                note:
                  "A total is on the live Cerritos College list (" +
                  e.total +
                  "). A second published total to check it against is not on file.",
              }
            : {
                name: "Units or hours",
                pts: 0,
                max: ge,
                missing: !0,
                note: "A published unit or hour total is not on file.",
              }
          : e.kind === "adult"
            ? e.total
              ? {
                  name: "Units or hours",
                  pts: 16,
                  max: ge,
                  note:
                    "Hours are on file in the scan (" +
                    e.total +
                    "). A second published total to check them against is not on file.",
                }
              : { name: "Units or hours", pts: 0, max: ge, missing: !0, note: "Hours are not on file in the scan." }
            : e.id === "as"
              ? {
                  name: "Units or hours",
                  pts: 12,
                  max: ge,
                  note: "The record's 34 to 38 units match the major, but the general education and electives that bring the associate degree to 60 units appear only on the bachelor's course map.",
                }
              : e.id === "reinf"
                ? {
                    name: "Units or hours",
                    pts: ge,
                    max: ge,
                    note: "The 34 units on the record match the certificate total.",
                  }
                : e.id === "struct"
                  ? {
                      name: "Units or hours",
                      pts: ge,
                      max: ge,
                      note: "The 38 units on the record match the certificate total.",
                    }
                  : e.id === "bs"
                    ? {
                        name: "Units or hours",
                        pts: ge,
                        max: ge,
                        note: "The record gives 120 units for the Reinforcing track and 124 for the Structural track. The sections add to both: 34 or 38 major units, 24 general education, 2 electives and 60 upper-division units.",
                      }
                    : e.id === "ladder"
                      ? {
                          name: "Units or hours",
                          pts: 0,
                          max: ge,
                          missing: !0,
                          note: "No unit or hour total is on file for this course map.",
                        }
                      : e.id === "preapp"
                        ? {
                            name: "Units or hours",
                            pts: 12,
                            max: ge,
                            note: "The 188 hours match the four courses on the record, but the program is listed in hours, not units, and the related credential's units are not on file.",
                          }
                        : {
                            name: "Units or hours",
                            pts: 0,
                            max: ge,
                            missing: !0,
                            note: "A published unit or hour total is not on file.",
                          },
      r2 = (e) =>
        e.kind === "adult"
          ? {
              name: "Source freshness",
              pts: 10,
              max: Je,
              note: "The source is a preliminary scan dated November 25, 2026, not a finished Cerritos list of agreements.",
            }
          : e.id === "bs"
            ? {
                name: "Source freshness",
                pts: 10,
                max: Je,
                note: "Lower-division courses follow the catalog, read on 3 December 2026. The upper-division list is the live CPL Pathways course map, read on 5 December 2026, which follows a June 2024 regional proposal; the 2026\u201327 catalog does not list the degree.",
              }
            : {
                name: "Source freshness",
                pts: Je,
                max: Je,
                note: "Program records were read from the Cerritos catalog and pathway files on 3 December 2026.",
              },
      i2 = (e) => {
        let t = t2(e),
          n = Math.max(0, Mr - 4 * t.length),
          r = "No known gaps from About this data apply to this row.";
        return (
          t.length === 1 ? (r = t[0]) : t.length > 1 && (r = t.length + " known gaps apply, including: " + t[0]),
          { name: "Known gaps", pts: n, max: Mr, note: r }
        );
      },
      o2 = (e, t) => {
        let n = [];
        e.filter((i) => i.missing).forEach((i) => {
          n.length < 3 && n.push(i.note);
        });
        let r = e
          .filter((i) => !i.missing)
          .slice()
          .sort((i, o) => i.pts / i.max - o.pts / o.max || i.pts - o.pts);
        return (
          t === "High"
            ? (e
                .filter((i) => i.pts === i.max)
                .slice(0, 2)
                .forEach((i) => {
                  n.length < 3 && n.indexOf(i.note) < 0 && n.push(i.note);
                }),
              r.forEach((i) => {
                i.pts < i.max && n.length < 3 && n.indexOf(i.note) < 0 && n.push(i.note);
              }))
            : r.forEach((i) => {
                i.pts < i.max && n.length < 3 && n.indexOf(i.note) < 0 && n.push(i.note);
              }),
          n.slice(0, 3)
        );
      };
    function vn(e) {
      let t = [n2(e), zp(e), r2(e), i2(e)],
        n = Math.round((t.reduce((o, s) => o + s.pts, 0) / t.reduce((o, s) => o + s.max, 0)) * 100),
        r = e.record === "Confirmed" ? Math.max(n, Ym) : n,
        i = Op(r);
      return { score: r, label: i, reasons: o2(t, i), signals: t };
    }
    var a2 = { High: "#3D5A73", Medium: "#8A7A4B", Low: "#6E6E68" };
    function s2(e, t, n) {
      let r = "Confidence " + t.score + " out of 100, " + t.label + ". " + t.reasons.join(" ");
      return React.createElement(
        "div",
        {
          "data-conf-bar": e,
          "data-conf-score": String(t.score),
          "data-conf-label": t.label,
          title: r,
          "aria-label": r,
          style: {
            display: "flex",
            flexDirection: "column",
            alignItems: n ? "flex-start" : "center",
            gap: 6,
            minWidth: 0,
            maxWidth: "100%",
          },
        },
        React.createElement(
          "div",
          { style: { display: "inline-flex", alignItems: "center", gap: 8, minWidth: 0 } },
          React.createElement(
            "span",
            {
              style: {
                display: "inline-block",
                width: 64,
                height: 8,
                flex: "0 0 64px",
                borderRadius: re,
                background: "rgba(28,28,26,0.08)",
                border: "1px solid " + g.border,
                overflow: "hidden",
                boxSizing: "border-box",
              },
              "aria-hidden": "true",
            },
            React.createElement("span", {
              "data-conf-fill": "true",
              style: {
                display: "block",
                height: "100%",
                width: t.score + "%",
                background: a2[t.label],
                borderRadius: re,
              },
            }),
          ),
          React.createElement(
            "span",
            {
              "data-conf-num": "true",
              style: {
                fontFamily: O,
                fontSize: H,
                fontWeight: 400,
                lineHeight: 1.5,
                color: g.body,
                whiteSpace: "nowrap",
              },
            },
            t.score,
          ),
        ),
        n
          ? t.reasons.map((i, o) =>
              React.createElement(
                "div",
                { key: o, style: { fontFamily: O, fontSize: H, fontWeight: 400, lineHeight: 1.5, color: g.muted } },
                i,
              ),
            )
          : null,
      );
    }
    var xc = (e) => e.reduce((t, n) => t + n, 0) / e.length;
    function l2(e) {
      let t = (n, r) => ({ score: n, label: Op(n), reasons: r, signals: [] });
      if (e === "courses") {
        let n = Math.round(xc(Pt.map((r) => vn(r).score)));
        return t(n, [
          "This is the average of the six college program confidence scores, using the same four signals.",
          "The bachelor's upper-division courses come from the live course map, which follows a June 2024 regional proposal and does not name terms.",
          "The associate degree record lists only the major (34 to 38 units).",
        ]);
      }
      if (e === "cpl") {
        let r = ["as", "reinf", "struct", "preapp"].map((c) => Pt.find((h) => h.id === c)).filter((c) => !!c),
          i = xc(r.map((c) => zp(c).pts)),
          l = Math.round(((i + Je + 0) / (ge + Je + Mr)) * 100);
        return t(l, [
          "A complete count of course exhibits to match is not on file, so the courses part is omitted rather than guessed, and the other parts are scaled to 100.",
          "Some credit records disagree, including Pre-Apprenticeship, and there is no Structural, Period 1 credential on file.",
          "Thirteen credit-by-exam exhibits that appear on course records are not in the Credentials list.",
        ]);
      }
      if (e === "creds") {
        let n = dt.filter((l) => l.name === "Plant Propagation").length,
          r = (Ee * (dt.length - n)) / dt.length,
          s = Math.round(((r + Je + 0) / (Ee + Je + Mr)) * 100);
        return t(s, [
          "A person-checked review status and a units check are not scored for this list; the other parts are scaled to 100.",
          "The 25 credentials that earn credit here and the 23 the college could add match the live Cerritos list as of 3 December 2026.",
          "This page does not show the college's other 49 earn-credit credentials, and Plant Propagation is listed with courses that do not appear to match it.",
        ]);
      }
      if (e === "careers") {
        let o = Math.round(((12 + Je + 0) / (ge + Je + Mr)) * 100);
        return t(o, [
          "Review status and a course-list match do not apply to job figures; the other parts are scaled to 100.",
          "The openings match the published Centers of Excellence figures, but the supervisor numbers are for all first-line construction supervisors, not ironworker supervisors alone.",
          "Openings or wages for ironworker supervisors as a narrower title, and internships, are not on file.",
        ]);
      }
      if (e === "adult") {
        let n = Math.round(xc(Wr.map((r) => vn(r).score)));
        return t(n, [
          "This is the average of the 31 adult school program confidence scores, using the same five signals.",
          "The source is a preliminary scan, not a finished Cerritos list of agreements.",
          "Hours are not on file for 22 of the 31 programs, and a person-checked review status is not on file.",
        ]);
      }
      if (e === "terms") {
        let n = Math.round((Je / (Ee + ge + Je + Mr)) * 100);
        return t(n, [
          "The only term layout on file for a Cerritos iron program is the Structural certificate's semester blocks. The live bachelor's course map lists years 3 and 4 in order and does not name the terms, and no published map is on file for the rest, so course placement and a published term total add 0.",
          "A check of published program maps in October 2026 reported none for the associate degree, both certificates, and Pre-Apprenticeship.",
        ]);
      }
      return t(0, ["A confidence score for this area is not on file."]);
    }
    var c2 = [
        {
          id: "courses",
          title: "Courses and units",
          summary:
            "Course names and unit counts come from the Cerritos catalog, read on 3 December 2026, and for the bachelor's upper division from the Los Angeles regional program record, read on 5 December 2026. The key gaps are that the regional record does not mark the upper-division general education, the associate record lists only the 34-to-38-unit major, and AED 36.03 has no title.",
        },
        {
          id: "cpl",
          title: "Credit for prior learning amounts",
          summary:
            "Credit already awarded at Cerritos is taken from the Mapping Articulated Pathways records and the college's credential list, read on 3 December 2026. Some records disagree, including Pre-Apprenticeship and the missing Structural, Period 1 credential, and thirteen credit-by-exam exhibits are not in the Credentials list.",
        },
        {
          id: "creds",
          title: "Credentials",
          summary:
            "The 25 credentials that earn credit here and the 23 the college could add match the live Cerritos list as of 3 December 2026. This page does not show the college's other 49 earn-credit credentials, and Plant Propagation is listed at the source with courses that do not appear to match it.",
        },
        {
          id: "careers",
          title: "Careers and job numbers",
          summary:
            "Openings and wages come from the Centers of Excellence Occupational Demand 2024\u20132029, supplied 16 September 2026, for the Los Angeles and Orange County regions. Supervisor figures are for all first-line construction supervisors, not ironworker supervisors alone, and internships are not on file.",
        },
        {
          id: "adult",
          title: "Adult school programs",
          summary:
            "These 31 programs come from a preliminary Partnership for Adult Academic and Career Education scan dated 25 November 2026. Hours are on file for only 9 of the 31, and a current Cerritos list of adult school agreements is not on file.",
        },
        {
          id: "terms",
          title: "The term layout",
          summary:
            "No published term-by-term map is on file for the associate degree, both certificates, or Pre-Apprenticeship (a check in October 2026). The live bachelor's course map lists years 3 and 4 in the order the regional record schedules them, and does not name the terms. The other maps on this page follow steps, catalog blocks, or apprenticeship periods.",
        },
        {
          id: "confidence",
          title: "Confidence",
          summary:
            "Confidence scores used to appear as a column on the Programs list. They rate how complete and consistent the records are, on a scale of 0 to 100, using the same signals described in the notes for each area on this page. The column is no longer on the list; the notes stay here.",
        },
      ],
      u2 = (e) => (e === "ra" ? "reinf" : e === "sa" ? "struct" : e === "ladder" ? "bs" : e),
      d2 = [
        { key: "title", label: "Program", w: 260 },
        { key: "award", label: "Award", w: 200 },
        { key: "total", label: "Total", w: 100 },
        { key: "courses", label: "Courses", w: 80 },
        { key: "here", label: "Earn credit here", w: 110 },
        { key: "adopt", label: "Could adopt", w: 90 },
        { key: "consider", label: "Statewide recommendations", w: 140 },
      ],
      La = [
        { key: "name", label: "Credential", w: 280 },
        { key: "issuer", label: "Issuer", w: 220 },
        { key: "status", label: "Credit status", w: 120 },
        { key: "course", label: "Course", w: 200 },
        { key: "units", label: "Units", w: 80 },
      ];
    function Fi(e, t, n) {
      let r = 0;
      if (typeof e == "number" && typeof t == "number") r = e - t;
      else {
        let i = e === null ? "" : String(e).toLowerCase(),
          o = t === null ? "" : String(t).toLowerCase();
        r = i < o ? -1 : i > o ? 1 : 0;
      }
      return n === "asc" ? r : -r;
    }
    function vp(e, t) {
      return t === "courses"
        ? e.courses
        : t === "here"
          ? e.here
          : t === "adopt"
            ? e.adopt
            : t === "consider"
              ? e.consider
              : t === "award"
                ? e.award
                : t === "total"
                  ? e.total
                  : t === "confidence"
                    ? vn(e).score
                    : t === "record"
                      ? e.record
                      : e.title;
    }
    function Ap(e, t) {
      return t === "issuer"
        ? e.issuer
        : t === "status"
          ? e.status
          : t === "course"
            ? e.course
            : t === "units"
              ? e.units
              : t === "rec"
                ? e.rec || ""
                : e.name;
    }
    function bp(e) {
      let t = e.rec || "";
      return t.indexOf("Statewide") >= 0 && t.indexOf("CPL-AI") >= 0 ? 2 : t ? 1 : 0;
    }
    function Gp(e, t) {
      return e.kind === "adult"
        ? t === "adult"
        : t === "adult"
          ? !1
          : t === "degree"
            ? e.kind === "degree"
            : t === "cert"
              ? e.kind === "cert"
              : t === "noncredit"
                ? e.kind === "noncredit"
                : t === "here"
                  ? (e.here || 0) > 0
                  : t === "adopt"
                    ? (e.adopt || 0) > 0
                    : t === "consider"
                      ? (e.consider || 0) > 0
                      : !0;
    }
    var f2 = {
        display: "inline",
        background: "none",
        border: "none",
        padding: 0,
        margin: 0,
        color: g.cobalt,
        fontFamily: O,
        fontWeight: 400,
        fontSize: H,
        lineHeight: 1.5,
        textDecoration: "underline",
        textDecorationThickness: 1,
        textUnderlineOffset: 3,
        cursor: "pointer",
      },
      Cp = {
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        lineHeight: 1,
        height: wt,
        minWidth: Ot,
        minHeight: wt,
        flexShrink: 0,
        background: g.white,
        padding: "0 4px",
        borderRadius: re,
        boxSizing: "border-box",
        fontFamily: O,
        fontSize: Hi,
        fontWeight: 400,
        color: g.seal,
        whiteSpace: "nowrap",
      },
      p2 = {
        A: "This course transfers to the California State University (CSU) and the University of California (UC). This comes from the Chancellor's Office course file (CB05 transfer status, fall 2025).",
        B: "This course transfers to the California State University (CSU). This comes from the Chancellor's Office course file (CB05 transfer status, fall 2025).",
      },
      h2 = "Not in the Chancellor's Office course file, so no transfer chip.",
      g2 =
        "Catalog footnotes: * listed in more than one area, and it counts in only one; (cross-listed) shared with another department, and it counts once; # not approved for any Cal-GETC area; % not approved for Cal-GETC Area 6.",
      Lc = (e) => {
        let { rows: t, prefix: n, openTip: r, setOpenTip: i } = e,
          [o, s] = U({}),
          l = Wt(null),
          [c, h] = U(1);
        sm(() => {
          let b = l.current;
          if (!b) return;
          let k = () => {
            let f = b.clientWidth - 24,
              u = Math.max(1, Math.floor((f + 12) / (Br + 12)));
            h((p) => (p === u ? p : u));
          };
          k();
          let L = typeof ResizeObserver < "u" ? new ResizeObserver(k) : null;
          return (
            L && L.observe(b),
            window.addEventListener("resize", k),
            () => {
              (L && L.disconnect(), window.removeEventListener("resize", k));
            }
          );
        }, []);
        let v = (b) => Math.min(t.length - 1, (Math.floor(b / c) + 1) * c - 1),
          A = (b, k) => {
            if (b.cb05 !== "A" && b.cb05 !== "B") return null;
            let L = "cb05-" + k,
              f = r === L,
              u = b.cb05 === "A" ? ["CSU", "UC"] : ["CSU"],
              N = b.cb05 === "A" ? "Transfers to CSU and UC" : "Transfers to CSU";
            return React.createElement(
              "span",
              {
                "data-def-chip": L,
                "data-transfer-chip": b.cb05,
                style: {
                  position: "relative",
                  flex: "0 0 auto",
                  display: "inline-flex",
                  alignItems: "center",
                  minHeight: 24,
                  verticalAlign: "middle",
                },
              },
              React.createElement(
                "button",
                {
                  type: "button",
                  "aria-label":
                    "Transfer status of " + b.code + ": " + N,
                  "aria-expanded": f ? "true" : "false",
                  "data-chip": L,
                  onClick: (p) => {
                    (p.preventDefault(), p.stopPropagation(), i(f ? null : L));
                  },
                  onKeyDown: stopInnerKey,
                  style: {
                    background: "none",
                    border: "none",
                    padding: 0,
                    margin: 0,
                    minHeight: 24,
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    color: g.seal,
                  },
                },
                u.map((F) =>
                  React.createElement(
                    "span",
                    {
                      key: F,
                      "data-transfer-chip-face": F,
                      style: {
                        ...Cp,
                        width: Ot,
                        boxShadow: f ? "0 0 0 1px " + g.seal : "0 0 0 1px " + g.border,
                      },
                    },
                    F,
                  ),
                ),
              ),
              f
                ? React.createElement(
                    "div",
                    {
                      "data-def-popup": L,
                      role: "dialog",
                      style: {
                        position: "absolute",
                        zIndex: 50,
                        top: "calc(100% + 6px)",
                        left: 0,
                        minWidth: 200,
                        maxWidth: 280,
                        background: g.white,
                        color: g.body,
                        border: "1px solid " + g.borderStrong,
                        borderRadius: re,
                        padding: "8px 10px",
                        boxShadow: "0 6px 18px rgba(28,28,26,0.16)",
                        fontFamily: O,
                        fontSize: H,
                        lineHeight: 1.5,
                        fontWeight: 400,
                        textAlign: "left",
                      },
                    },
                    p2[b.cb05],
                  )
                : null,
            );
          },
          y = (b) => {
            if (!b.cvc) return null;
            let k = "Show " + b.code + " on the California Virtual Campus in a side bar",
              L = !!e.cvcPanel && e.cvcPanel.code === b.code;
            return React.createElement(
              "button",
              {
                type: "button",
                "aria-label": k,
                title: k,
                "aria-expanded": L ? "true" : "false",
                "data-cvc-chip": b.code,
                "data-cvc-open": L ? "true" : void 0,
                onClick: (f) => {
                  (f.stopPropagation(), e.setCvcPanel(L ? null : { code: b.code, title: b.title, id: b.cvc }));
                },
                style: {
                  background: "none",
                  border: "none",
                  padding: 0,
                  margin: 0,
                  minHeight: 24,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  color: g.seal,
                },
              },
              React.createElement(
                "span",
                {
                  "data-cvc-chip-face": "true",
                  style: {
                    ...Cp,
                    width: Ot,
                    boxShadow: L ? "0 0 0 2px " + g.seal : "0 0 0 1px " + g.border,
                    textTransform: "uppercase",
                  },
                },
                "CVC",
              ),
            );
          },
          E = (b, k, L) =>
            React.createElement(
              "div",
              { "data-ge-course-list": b.code, style: { marginTop: 8 } },
              React.createElement(
                "ul",
                {
                  style: {
                    listStyle: "none",
                    margin: 0,
                    padding: 0,
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 300px), 1fr))",
                    gap: "6px 16px",
                  },
                },
                L.map((f, u) =>
                  React.createElement(
                    "li",
                    {
                      key: f.code + "-" + u,
                      "data-ge-course": f.code,
                      "data-ge-course-cb05": f.cb05 || "missing",
                      "data-ge-course-selected": e.cvcPanel && e.cvcPanel.code === f.code ? "true" : void 0,
                      style: {
                        fontFamily: O,
                        fontSize: H,
                        lineHeight: 1.5,
                        color: g.body,
                        minWidth: 0,
                        padding: "2px 6px 4px",
                        borderBottom: "1px solid " + g.border,
                        borderRadius: re,
                        background: e.cvcPanel && e.cvcPanel.code === f.code ? g.subtle : void 0,
                        boxShadow: e.cvcPanel && e.cvcPanel.code === f.code ? "0 0 0 2px " + g.seal : void 0,
                      },
                    },
                    React.createElement(
                      "div",
                      null,
                      React.createElement("span", { style: { color: g.ink, fontWeight: 700 } }, f.code),
                      " ",
                      React.createElement("span", null, f.title),
                      " ",
                      React.createElement("span", { style: { color: g.muted } }, f.units, " units"),
                    ),
                    React.createElement(
                      "div",
                      {
                        "data-ge-course-chips": "true",
                        style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0 6px" },
                      },
                      A(f, k + "-" + u),
                      y(f),
                    ),
                    f.cb05 === null
                      ? React.createElement("div", { "data-cb05-missing": "true", style: { color: g.muted } }, h2)
                      : null,
                  ),
                ),
              ),
              React.createElement(
                "div",
                { style: { color: g.muted, marginTop: 8, fontFamily: O, fontSize: H, lineHeight: 1.5 } },
                g2,
              ),
            );
        return React.createElement(
          "div",
          {
            ref: l,
            "data-ge-area-grid": "true",
            "data-card-grid": "true",
            style: {
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, " + Br + "px), 1fr))",
              gap: 12,
              padding: 12,
              alignItems: "start",
              width: "100%",
              boxSizing: "border-box",
            },
          },
          t
            .map((b, k) => {
              let L = n + "-" + k,
                f = Tc[b.code] || [],
                u = !!o[L],
                p = b.note.indexOf("CLEP") === 0,
                C = f.length;
              return React.createElement(
                "div",
                {
                  key: L,
                  "data-card-kind": "course",
                  "data-ge-area": b.code,
                  "data-ge-area-grown": u ? "true" : "false",
                  "data-ge-area-count": String(C),
                  style: {
                    boxSizing: "border-box",
                    border: "1px solid " + g.border,
                    borderRadius: re,
                    padding: "10px 14px",
                    background: g.white,
                    minWidth: 0,
                    textAlign: "left",
                  },
                },
                React.createElement(
                  "div",
                  null,
                  React.createElement(
                    "span",
                    { style: { fontFamily: O, fontSize: H, lineHeight: 1.5, color: g.ink, fontWeight: 700 } },
                    b.code,
                  ),
                  " ",
                  React.createElement(
                    "span",
                    { style: { fontFamily: O, fontSize: H, lineHeight: 1.5, color: g.muted } },
                    b.u,
                  ),
                ),
                React.createElement(
                  "div",
                  { style: { fontFamily: O, fontSize: H, lineHeight: 1.5, color: g.body } },
                  b.t,
                ),
                p
                  ? React.createElement(
                      "div",
                      {
                        "data-card-chips": "true",
                        style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 2 },
                      },
                      e.cplChip(b, L),
                    )
                  : null,
                C
                  ? React.createElement(
                      "div",
                      { style: { marginTop: 6 } },
                      React.createElement(
                        "button",
                        {
                          type: "button",
                          "data-ge-area-toggle": b.code,
                          "aria-expanded": u ? "true" : "false",
                          onClick: () => s((I) => ({ ...I, [L]: !I[L] })),
                          style: f2,
                        },
                        u ? "Hide the " + C + " courses" : "Show the " + C + " courses",
                      ),
                    )
                  : null,
              );
            })
            .flatMap((b, k) => {
              let L = n + "-" + k,
                f = t
                  .map((u, p) => ({ r: u, j: p, k: n + "-" + p }))
                  .filter((u) => o[u.k] && (Tc[u.r.code] || []).length && n + "-" + v(u.j) === L);
              return f.length
                ? [
                    b,
                    ...f.map(({ r: u, j: p, k: C }) => {
                      let I = Tc[u.code] || [];
                      return React.createElement(
                        "div",
                        {
                          key: "full-" + C,
                          "data-ge-full-row": u.code,
                          style: {
                            gridColumn: "1 / -1",
                            padding: "6px 14px 12px",
                            border: "1px solid " + g.borderStrong,
                            borderRadius: re,
                            background: g.white,
                            boxSizing: "border-box",
                            minWidth: 0,
                            textAlign: "left",
                          },
                        },
                        React.createElement(
                          "div",
                          { style: { display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0 12px" } },
                          React.createElement(
                            "span",
                            { style: { fontFamily: O, fontSize: H, lineHeight: 1.5, color: g.ink, fontWeight: 700 } },
                            u.code + ", " + u.t + ": " + I.length + " courses",
                          ),
                        ),
                        E(u, C + "-full", I),
                      );
                    }),
                  ]
                : [b];
            }),
        );
      };
    function m2({ pick: e, setPick: t }) {
      let n = Ra(e),
        r = n.iron,
        i = !!n.all,
        o = mp(n),
        s = Dm(n),
        l = s.filter((a) => a.status.indexOf("Earns") === 0).length,
        c = s.filter((a) => a.status === "Could be added").length,
        h = s.length,
        v = s.filter((a) => a.status === "Could be added" && !!a.rec).length,
        [A, y] = U(n.name),
        [E, b] = U(!1),
        [k, L] = U(!1),
        [f, u] = U(-1),
        p = Wt(null),
        [C, I] = U("Programs"),
        [B, R] = U(""),
        [N, Z] = U(""),
        [W, xe] = U("all"),
        [bn, jp] = U({ key: "title", dir: "asc" }),
        [$i, Vp] = U({ key: "name", dir: "asc" }),
        [Wc, $p] = U({}),
        [$n, Cn] = U(null),
        [Qn, Qi] = U(null),
        [me, Or] = U(null),
        Oc = Wt(null),
        Fc = (a) => $p((d) => ({ ...d, [a]: !d[a] })),
        [Hc, Qp] = U({}),
        Ki = (a) => Qp((d) => ({ ...d, [a]: !d[a] })),
        [Yi, Ji] = U({}),
        [Kp, qi] = U(!r),
        [_t, _c] = U(!1),
        [Xi, zc] = U(!1),
        [M, kt] = U(null),
        [Kn, Yp] = U({}),
        [Gc, Uc] = U(null),
        [Jp, qp] = U({}),
        Yn = Wt(null),
        jc = Wt(null),
        Vc = Wt(null),
        [Zi, Xp] = U(!1),
        [Ge, $c] = U(null),
        Zp = Wt(null),
        Jn = Wt(null),
        T = { fontFamily: O, fontSize: H, fontWeight: 400, lineHeight: 1.5, color: g.body },
        j = { ...T, color: g.ink, fontWeight: 700 },
        Sn = { ...T, color: g.muted },
        J = {
          display: "inline",
          background: "none",
          border: "none",
          padding: 0,
          margin: 0,
          color: g.cobalt,
          fontFamily: O,
          fontWeight: 400,
          fontSize: H,
          lineHeight: 1.5,
          textDecoration: "underline",
          textDecorationThickness: 1,
          textUnderlineOffset: 3,
          cursor: "pointer",
        },
        e1 = { ...J, textDecoration: "none" },
        _a = (a) => ({
          fontFamily: O,
          fontSize: H,
          fontWeight: 400,
          lineHeight: 1.5,
          color: g.seal,
          textDecoration: "none",
          cursor: "pointer",
          background: a ? g.gold : g.goldSoft,
          border: "1px solid " + g.border,
          borderRadius: "6px 6px 0 0",
          padding: "6px 12px",
          marginBottom: -1,
          position: "relative",
        }),
        Fr = (a) => (d) => {
          (d.key === "Enter" || d.key === " ") && (d.preventDefault(), a());
        },
        za = (a, d, m) =>
          React.createElement("button", { type: "button", onClick: d, style: { ...J, fontWeight: m ? 700 : 400 } }, a),
        Ga = (a, d, m) =>
          React.createElement(
            "a",
            { href: d, target: "_blank", rel: "noopener noreferrer", "data-leave-link": m, style: J },
            a,
          ),
        Xe = (a) => {
          let d = Yn.current;
          ((Jn.current = d ? d.scrollTop : 0), a());
        };
      (St(() => {
        Jn.current == null || !Yn.current || (Yn.current.scrollTop = Jn.current);
      }),
        St(() => {
          if (Jn.current == null) return;
          let a = Jn.current,
            d = window.requestAnimationFrame(() => {
              (Yn.current && (Yn.current.scrollTop = a), (Jn.current = null));
            });
          return () => window.cancelAnimationFrame(d);
        }),
        St(() => {
          if (!Qn) return;
          let a = (w) => {
              let D = Oc.current,
                z = w.target;
              (D && z && D.contains(z)) || Qi(null);
            },
            d = (w) => {
              w.key === "Escape" && Qi(null);
            },
            m = !1,
            S = window.setTimeout(() => {
              ((m = !0), document.addEventListener("pointerdown", a, !0), document.addEventListener("keydown", d, !0));
            }, 0);
          return () => {
            (window.clearTimeout(S),
              m &&
                (document.removeEventListener("pointerdown", a, !0), document.removeEventListener("keydown", d, !0)));
          };
        }, [Qn]),
        St(() => {
          if (!$n) return;
          let a = (w) => {
              let D = w.target;
              (D && D.closest && D.closest("[data-def-popup], [data-def-chip]")) || Cn(null);
            },
            d = (w) => {
              w.key === "Escape" && Cn(null);
            },
            m = !1,
            S = window.setTimeout(() => {
              ((m = !0), document.addEventListener("pointerdown", a, !0), document.addEventListener("keydown", d, !0));
            }, 0);
          return () => {
            (window.clearTimeout(S),
              m &&
                (document.removeEventListener("pointerdown", a, !0), document.removeEventListener("keydown", d, !0)));
          };
        }, [$n]));
      let Qc = () =>
          React.createElement(
            "svg",
            {
              "aria-hidden": "true",
              width: "8",
              height: "8",
              viewBox: "0 0 8 8",
              style: { marginLeft: 2, flex: "0 0 auto" },
            },
            React.createElement("path", {
              d: "M1.5 6.5 L6.5 1.5 M3 1.5 H6.5 V5",
              fill: "none",
              stroke: g.seal,
              strokeWidth: "1",
            }),
          ),
        Kc = (a) => (d) => {
          (d.stopPropagation(), Qi(a));
        },
        A2 = (a) => {
          a.stopPropagation();
        },
        Yc = (a) => {
          let d = cp[a];
          return d ? t1(a, d.title, d.id) : null;
        },
        t1 = (a, d, m) => {
          let S = "Show " + a + " on the California Virtual Campus in a side bar",
            w = !!me && me.code === a;
          return React.createElement(
            "button",
            {
              type: "button",
              "aria-label": S,
              title: S,
              "aria-expanded": w ? "true" : "false",
              "data-cvc-chip": a,
              "data-cvc-open": w ? "true" : void 0,
              onClick: (D) => {
                (D.stopPropagation(), Or(w ? null : { code: a, title: d, id: m }));
              },
              onKeyDown: (D) => {
                D.stopPropagation();
              },
              style: {
                background: "none",
                border: "none",
                padding: 0,
                margin: 0,
                minHeight: 24,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                color: g.seal,
              },
            },
            React.createElement(
              "span",
              {
                className: "ul",
                "data-cvc-chip-face": "true",
                style: {
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  lineHeight: 1,
                  width: Ot,
                  height: wt,
                  minWidth: Ot,
                  minHeight: wt,
                  flexShrink: 0,
                  background: g.white,
                  padding: "0 4px",
                  borderRadius: re,
                  boxSizing: "border-box",
                  boxShadow: w ? "0 0 0 2px " + g.seal : "0 0 0 1px " + g.border,
                  fontFamily: O,
                  fontSize: Hi,
                  fontWeight: 400,
                  textTransform: "uppercase",
                  color: g.seal,
                },
              },
              "CVC",
            ),
          );
        },
        Jc = (a) => null,
        n1 = (a) =>
          a === "start"
            ? "preapp"
            : a === "apprenticeship" || a === "certificates"
              ? "struct"
              : a === "associate"
                ? "as"
                : a === "ge"
                  ? "cge"
                  : "bs",
        wn = M && M.kind === "courses" ? u2(M.progId) : M && M.kind === "step" ? n1(M.id) : "bs",
        Ua = Vi[wn] || [],
        qc = (a) => {
          let d = yn(a);
          return Ua.length ? d.some((m) => Ua.indexOf(m) >= 0) : !1;
        },
        Hr = (a) => a.filter((d) => Ua.indexOf(d) >= 0),
        ja = (r ? wm : [])
          .map((a) => {
            let d = a.members.filter((z) => qc(z));
            if (!d.length) return null;
            let m = qe(d.map((z) => Hr(yn(z)))),
              S = mn(m),
              w = a.unitLabel;
            a.id === "apprenticeship"
              ? (w = S ? "up to " + S + " units" : "Units not on file")
              : a.id === "preapp"
                ? (w = a.unitLabel)
                : (w = S ? Rc(String(S)) : "Units not on file");
            let D = [];
            return (
              d.forEach((z) => {
                D.indexOf(z.issuer) < 0 && D.push(z.issuer);
              }),
              { id: a.id, name: a.name, unitLabel: w, issuer: D.length === 1 ? D[0] : "", members: d }
            );
          })
          .filter((a) => !!a),
        qn = ja.slice().sort((a, d) => {
          let m = mn(qe(d.members.map((w) => Hr(yn(w))))),
            S = mn(qe(a.members.map((w) => Hr(yn(w)))));
          return m - S;
        })[0],
        Xc = qn ? mn(qe(qn.members.map((a) => Hr(yn(a))))) : 0,
        r1 = qn ? Sm(qn.name, qn.issuer, []).label : "",
        i1 =
          qn && Xc
            ? r1 + "? Get up to " + Xc + " units at " + sp
            : "Have training or work experience? See what may count at " + sp,
        o1 = (a, d) => {
          if (!a) return null;
          let m = lp(a);
          return d || m === a
            ? React.createElement("span", { title: a }, a)
            : React.createElement("span", { title: a }, m);
        },
        Zc = wp.filter((a) => Yi[a.name] && qc(a)),
        Va = qe(Zc.map((a) => Hr(yn(a)))),
        eo = {};
      Va.forEach((a) => {
        eo[a] = !0;
      });
      let $a = mn(Va),
        _r = Zc.length > 0,
        a1 = "0 0 0 3px " + g.goldSoft,
        s1 = "0 0 0 2px " + g.seal,
        eu = (a, d) => {
          let m = [a ? s1 : "", d ? a1 : ""].filter((S) => !!S).join(", ");
          return m ? { boxShadow: m, position: "relative", zIndex: 2 } : {};
        },
        tu = (a) => a.some((d) => eo[d]),
        l1 = (a) => _r && (a === "whole" ? Va.length > 0 : tu(_m(a))),
        nu = (a) => {
          let d = a.members.filter((m) => Yi[m.name]).length;
          return d === 0 ? "none" : d === a.members.length ? "all" : "some";
        },
        b2 = (a) =>
          Ji((d) => {
            let m = { ...d };
            return (m[a] ? delete m[a] : (m[a] = !0), m);
          }),
        c1 = (a) => {
          let d = nu(a) === "all";
          Ji((m) => {
            let S = { ...m };
            return (
              a.members.forEach((w) => {
                d ? delete S[w.name] : (S[w.name] = !0);
              }),
              S
            );
          });
        },
        u1 = () => Ji({}),
        d1 = (a) =>
          !_r || a.missing
            ? !1
            : eo[a.code]
              ? !0
              : a.act && a.act.indexOf("prog:") === 0
                ? tu(Vi[a.act.slice(5)] || [])
                : !1,
        C2 = (a) => a.replace(/^Ironworker Apprenticeship — /, ""),
        zt = (a, d, m) => {
          let S = $n === a;
          return React.createElement(
            "span",
            {
              "data-def-chip": a,
              style: {
                position: "relative",
                flex: "0 0 auto",
                display: "inline-flex",
                alignItems: "center",
                minHeight: 24,
                verticalAlign: "middle",
              },
            },
            React.createElement(
              "button",
              {
                type: "button",
                "aria-label": d,
                "aria-expanded": S ? "true" : "false",
                "data-chip": a,
                onClick: (w) => {
                  (w.preventDefault(), w.stopPropagation(), Cn(S ? null : a));
                },
                onKeyDown: stopInnerKey,
                style: {
                  background: "none",
                  border: "none",
                  padding: 0,
                  margin: 0,
                  minHeight: 24,
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  color: g.seal,
                },
              },
              React.createElement(
                "span",
                {
                  className: "ul",
                  "data-cpl-chip": "true",
                  style: {
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    lineHeight: 1,
                    width: Ot,
                    height: wt,
                    minWidth: Ot,
                    minHeight: wt,
                    flexShrink: 0,
                    background: g.white,
                    padding: "0 4px",
                    borderRadius: re,
                    boxSizing: "border-box",
                    boxShadow: S ? "0 0 0 1px " + g.seal : "0 0 0 1px " + g.border,
                    fontFamily: O,
                    fontSize: Hi,
                    fontWeight: 400,
                    textTransform: "uppercase",
                    color: g.seal,
                  },
                },
                "CPL",
              ),
            ),
            S
              ? React.createElement(
                  "div",
                  {
                    "data-def-popup": a,
                    role: "dialog",
                    style: {
                      position: "absolute",
                      zIndex: 50,
                      top: "calc(100% + 6px)",
                      left: 0,
                      minWidth: 200,
                      maxWidth: 280,
                      background: g.white,
                      color: g.body,
                      border: "1px solid " + g.borderStrong,
                      borderRadius: re,
                      padding: "8px 10px",
                      fontFamily: O,
                      fontSize: H,
                      lineHeight: 1.5,
                      boxShadow: "0 6px 18px rgba(0,47,109,0.18)",
                      whiteSpace: "normal",
                      textAlign: "left",
                      textTransform: "none",
                      fontWeight: 400,
                    },
                  },
                  m,
                )
              : null,
          );
        },
        f1 = () =>
          React.createElement(
            "span",
            {
              "aria-hidden": "true",
              "data-cpl-chip": "true",
              style: {
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                lineHeight: 1,
                width: Ot,
                height: wt,
                minWidth: Ot,
                minHeight: wt,
                flexShrink: 0,
                background: g.white,
                padding: "0 4px",
                borderRadius: re,
                boxSizing: "border-box",
                boxShadow: "0 0 0 1px " + g.border,
                fontFamily: O,
                fontSize: Hi,
                fontWeight: 400,
                textTransform: "uppercase",
                color: g.seal,
              },
            },
            "CPL",
          ),
        p1 = () =>
          React.createElement("div", { style: T }, "The CPL icon marks a course you can earn credit for at Cerritos."),
        Pn = (a) => {
          let d = (a || "").trim();
          return d ? (/[.!?]$/.test(d) ? d : d + ".") : "";
        },
        h1 = (a) => a.some((d) => d.cards.some((m) => !m.missing && (m.cpl || m.clep))),
        Gt = "The CPL icon marks a course you can earn credit for at Cerritos.",
        ft = { fontFamily: O, fontSize: H, fontWeight: 400, lineHeight: 1.5, overflowWrap: "anywhere" },
        g1 = (a) => {
          let d = [],
            m = Ie[a.code];
          if (
            (m &&
              m.x &&
              m.x.length &&
              m.x.forEach((w) => {
                let D = [w[0], w[1], w[2] ? "MAP exhibit " + w[2] : ""].filter((z) => !!z);
                D.length && d.push(D.join(" \xB7 "));
              }),
            a.act && a.act.indexOf("card:") === 0)
          ) {
            let w = Oa[parseInt(a.act.slice(5), 10)] || [];
            w[2] && d.indexOf(w[2]) < 0 && d.push(w[2]);
          }
          let S = Nr.find((w) => w.code === a.code) || Ft.find((w) => w.code === a.code);
          return (S && S.note && d.indexOf(S.note) < 0 && d.push(S.note), d.filter((w) => !!w));
        },
        ru = (a) => {
          let d = ct[a],
            m = [];
          return (
            ji[a] && m.push("Program number " + ji[a] + "."),
            d && d.credit && m.push(Pn(d.credit)),
            Rr[a] && m.push(Pn(Rr[a])),
            d && d.stack && m.push(d.stack),
            m
          );
        },
        m1 = (a) => {
          let d = kc.filter((S) => S.soc === a)[0];
          if (!d) return [];
          let m = [];
          return (
            d.entry && m.push("Typical entry: " + d.entry + "."),
            d.regions.forEach((S) => {
              m.push(
                S.name +
                  ": " +
                  S.openings +
                  " openings a year, $" +
                  S.hourly +
                  " an hour, $" +
                  S.annual.toLocaleString("en-US") +
                  " a year, " +
                  S.growth +
                  " growth, " +
                  S.jobs.toLocaleString("en-US") +
                  " jobs.",
              );
            }),
            d.caveat && m.push(d.caveat),
            m
          );
        },
        iu = (a, d, m) => {
          let S = !!Wc[d],
            w = d1(a),
            D = a.missing ? g.subtle : g.white,
            z = { ...ft, color: a.missing ? g.muted : g.ink, fontWeight: 700 },
            Ze = { ...ft, color: g.muted },
            ht = !!cp[a.code],
            Ut = !!(up[a.code] && up[a.code].url),
            V = m === "prog" && a.act && a.act.indexOf("prog:") === 0 ? a.act.slice(5) : "",
            jt =
              m === "prog" && V
                ? ru(V)
                : m === "occ" && a.act && a.act.indexOf("occ:") === 0
                  ? m1(a.act.slice(4))
                  : g1(a),
            Zn = !a.compact && jt.length > 0,
            Ur = !!(a.cpl || a.clep) || ht || Ut,
            io = !!(m === "prog" && au(V, a.code)),
            ts = io ? a.t : a.code,
            oo = a.u,
            Vt = io ? "" : a.t,
            $t = !!(V && ct[V]),
            kn = V === "bsup" ? Pt.find((De) => De.id === "bs") : Pt.find((De) => De.id === V),
            G1 = m === "prog" && (V === "as" || V === "reinf" || V === "struct" || V === "bsup" || V === "bs"),
            Qt = V ? Ma[V] : "",
            jr = !!(Qt && Kn[Qt] === V),
            U1 = (De) => {
              (De && De.stopPropagation(), Zn && Fc(d));
            },
            cardOpen = !!(m === "prog" && $t),
            cardAct = cardOpen || !!Qt,
            cardName = [ts, Vt].filter((De) => !!De).join(", "),
            fromInner = (De) => {
              let Tn = De.target,
                Cu =
                  Tn && Tn.closest
                    ? Tn.closest(
                        "button, a[href], input, select, textarea, [role=button], [role=dialog], [data-def-popup]",
                      )
                    : null;
              return !!Cu && Cu !== De.currentTarget;
            };
          return React.createElement(
            "div",
            {
              key: d,
              "data-card-kind": m,
              "data-card-code": a.code,
              "data-card-grown": S ? "true" : "false",
              "data-prog-card": V || void 0,
              "data-chosen": jr ? "true" : void 0,
              "data-cpl-halo": w ? "true" : "false",
              "data-cvc-selected": me && me.code === a.code ? "true" : void 0,
              role: cardAct ? "button" : void 0,
              tabIndex: cardAct ? 0 : void 0,
              "aria-pressed": !cardOpen && Qt ? jr : void 0,
              "aria-label": cardOpen ? "Open courses for " + cardName : void 0,
              "data-card-opens-courses": cardOpen ? V : void 0,
              className: cardOpen ? "cplpw-opencard" : void 0,
              onClick: cardOpen
                ? (De) => {
                    fromInner(De) || lu(V);
                  }
                : Qt
                  ? () => cu(V)
                  : void 0,
              onKeyDown: cardOpen
                ? (De) => {
                    De.target === De.currentTarget && (De.key === "Enter" || De.key === " ") && (De.preventDefault(), lu(V));
                  }
                : Qt
                  ? Fr(() => cu(V))
                  : void 0,
              style: {
                boxSizing: "border-box",
                height: "auto",
                minHeight: tp,
                border: a.missing ? "1px dashed " + g.borderStrong : "1px solid " + (jr ? g.gold : g.border),
                borderRadius: re,
                padding: "10px 14px",
                background: jr ? g.goldSoft : D,
                display: "flex",
                flexDirection: "column",
                alignItems: "stretch",
                gap: 0,
                minWidth: 0,
                textAlign: "left",
                cursor: cardAct ? "pointer" : "default",
                ...eu(jr, w),
                ...(me && me.code === a.code ? { boxShadow: "0 0 0 2px " + g.seal } : {}),
              },
            },
            React.createElement(
              "div",
              { style: { display: "flex", alignItems: "flex-start", gap: 8, minWidth: 0, width: "100%" } },
              React.createElement(
                "div",
                { style: { minWidth: 0, flex: 1 } },
                React.createElement("span", { style: z }, ts),
                oo
                  ? React.createElement(React.Fragment, null, " ", React.createElement("span", { style: Ze }, oo))
                  : null,
                Vt ? React.createElement("div", { style: { ...ft, color: g.body } }, Vt) : null,
                a.compact && Ur
                  ? React.createElement(
                      "div",
                      {
                        "data-card-chips": "true",
                        style: { display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 2 },
                      },
                      a.cpl || a.clep
                        ? zt(
                            (a.clep ? "clep-card-" : "course:") + a.code + "-" + d,
                            "CPL: the meaning of this mark on " + (a.code || "this card"),
                            Gt,
                          )
                        : null,
                      Yc(a.code),
                      Jc(a.code),
                    )
                  : null,
                G1
                  ? kn
                    ? React.createElement(
                        "div",
                        {
                          "data-conf-face": V,
                          "data-conf-score": String(vn(kn).score),
                          "aria-label": "Confidence in completeness and accuracy: " + vn(kn).score,
                          style: { marginTop: 8, width: "100%", minWidth: 0 },
                        },
                        React.createElement(
                          "div",
                          { style: { ...ft, color: g.body } },
                          "Confidence in completeness and accuracy: ",
                          vn(kn).score,
                        ),
                        React.createElement(
                          "div",
                          {
                            style: {
                              marginTop: 4,
                              width: "100%",
                              height: 8,
                              borderRadius: re,
                              background: "rgba(28,28,26,0.08)",
                              border: "1px solid " + g.border,
                              overflow: "hidden",
                              boxSizing: "border-box",
                            },
                            "aria-hidden": "true",
                          },
                          React.createElement("span", {
                            "data-conf-fill": "true",
                            style: {
                              display: "block",
                              height: "100%",
                              width: vn(kn).score + "%",
                              background: g.seal,
                              borderRadius: re,
                            },
                          }),
                        ),
                      )
                    : React.createElement(
                        "div",
                        {
                          "data-conf-face": V,
                          "data-conf-score": "none",
                          style: { ...ft, color: g.muted, marginTop: 8 },
                        },
                        "Confidence not scored yet",
                      )
                  : null,
                (() => {
                  let De =
                    (a.act && a.act.indexOf("card:") === 0 ? (Oa[parseInt(a.act.slice(5), 10)] || [])[2] : "") ||
                    (Nr.find((ns) => ns.code === a.code) || { note: "" }).note;
                  return De && !Ie[a.code] && !a.compact
                    ? React.createElement("div", { style: { ...ft, color: g.muted } }, De)
                    : null;
                })(),
              ),
            ),
            Ur && !a.compact
              ? React.createElement(
                  "div",
                  {
                    "data-card-chips": "true",
                    style: {
                      flex: "0 0 auto",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 6,
                      width: "100%",
                    },
                  },
                  a.cpl || a.clep
                    ? zt(
                        (a.clep ? "clep-card-" : "course:") + a.code + "-" + d,
                        "CPL: the meaning of this mark on " + (a.code || "this card"),
                        Gt,
                      )
                    : null,
                  Yc(a.code),
                  Jc(a.code),
                )
              : null,
            Zn || $t
              ? React.createElement(
                  "div",
                  { style: { display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0 12px", marginTop: 6 } },
                  Zn
                    ? React.createElement(
                        "button",
                        { type: "button", "data-card-details": d, "aria-expanded": S, onClick: U1, onKeyDown: stopInnerKey, style: J },
                        S ? "Hide details" : "Details",
                      )
                    : null,
                  $t
                    ? React.createElement(
                        "button",
                        {
                          type: "button",
                          "data-open-courses": V,
                          onClick: (De) => {
                            (De.stopPropagation(), lu(V));
                          },
                          onKeyDown: stopInnerKey,
                          style: J,
                        },
                        "Open courses",
                      )
                    : null,
                )
              : null,
            S && jt.length
              ? React.createElement(
                  "div",
                  { "data-card-facts": d, style: { marginTop: 8, display: "flex", flexDirection: "column", gap: 4 } },
                  jt.map((De, ns) => React.createElement("div", { key: ns, style: T }, De)),
                )
              : null,
          );
        },
        ou = (a) =>
          React.createElement(
            "span",
            {
              "aria-hidden": "true",
              style: {
                flex: "0 0 auto",
                alignSelf: a === "right" ? "center" : void 0,
                display: "inline-flex",
                justifyContent: "center",
                alignItems: "center",
                padding: a === "down" ? "0 0 8px" : "0 2px",
              },
            },
            a === "down" ? "\u2193" : "\u2192",
          ),
        zr = (a, d, m, S) =>
          m
            ? React.createElement(
                "div",
                { style: { display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 6, padding: 12 } },
                a.map((w, D) =>
                  React.createElement(
                    "div",
                    {
                      key: d + "-" + D,
                      style: { display: "flex", alignItems: "flex-start", gap: 6, flex: "0 0 auto", width: Br + 22 },
                    },
                    React.createElement("div", { style: { flex: 1, minWidth: 0 } }, iu(w, d + "-" + D, S)),
                    D < a.length - 1 ? ou("right") : null,
                  ),
                ),
              )
            : React.createElement(
                "div",
                {
                  "data-card-grid": "true",
                  style: {
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, " + Br + "px), 1fr))",
                    gap: 12,
                    padding: 12,
                    alignItems: "stretch",
                    justifyContent: "stretch",
                    width: "100%",
                    boxSizing: "border-box",
                  },
                },
                a.map((w, D) => iu(w, d + "-" + D, S)),
              ),
        y1 = (a) =>
          React.createElement(
            "section",
            {
              key: a.id,
              "aria-label": a.title,
              style: {
                background: g.white,
                border: "1px solid " + g.border,
                borderRadius: re,
                marginBottom: a.seq ? 6 : 12,
                minWidth: 0,
              },
            },
            React.createElement(
              "header",
              {
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  gap: "6px 12px",
                  padding: "10px 14px",
                  borderBottom: "1px solid " + g.border,
                },
              },
              React.createElement(
                "span",
                {
                  style: {
                    fontFamily: O,
                    fontSize: H,
                    fontWeight: 700,
                    letterSpacing: "0.05em",
                    textTransform: "uppercase",
                    color: g.seal,
                    background: "#ECE9E2",
                    borderRadius: 999,
                    padding: "2px 9px",
                  },
                },
                a.pill,
              ),
              React.createElement(
                "h4",
                {
                  style: {
                    margin: 0,
                    fontFamily: O,
                    fontSize: H,
                    fontWeight: 700,
                    color: g.ink,
                    minWidth: 0,
                    flex: "1 1 240px",
                  },
                },
                a.title,
              ),
              a.rule ? React.createElement("span", { style: { ...T, color: g.muted } }, a.rule) : null,
              a.units ? React.createElement("span", { style: { ...j } }, a.units) : null,
            ),
            a.note
              ? React.createElement("div", { "data-band-note": a.id, style: { ...T, padding: "10px 14px" } }, a.note)
              : null,
            a.cards.length ? zr(a.cards, a.id, !!a.ordered, "course") : null,
          ),
        Qa = (a) =>
          React.createElement(
            React.Fragment,
            null,
            a.map((d, m) =>
              React.createElement(
                "div",
                { key: d.id },
                y1(d),
                d.seq && m < a.length - 1
                  ? React.createElement("div", { style: { textAlign: "center", margin: "0 0 6px" } }, ou("down"))
                  : null,
              ),
            ),
          ),
        Ka = (a) => {
          let d = zi.filter((m) => m.id === a)[0];
          return d ? d.stage : a;
        },
        S2 = (a) => {
          let d = zi.findIndex((m) => m.id === a);
          return d >= 0 ? d + 1 : 0;
        },
        au = (a, d) => !!(ji[a] || (d && /^\d{5}$/.test(d))),
        su = (a) => {
          let d = Ui[a];
          return d ? (au(a, d.code) ? d.t : d.code || d.t) : a;
        },
        v1 = (a) => {
          let d = su(a);
          return (d.indexOf("Apprenticeship: ") === 0 && d.length > 40 && (d = d.slice(16)), d);
        },
        A1 = (a) =>
          a === "certificates"
            ? "Choose one certificate to see its path."
            : a === "apprenticeship"
              ? "Choose one track to see its path."
              : "Choose one to see its path.",
        b1 = (a) => {
          kt((d) => (d && d.kind === "step" && d.id === a ? null : { kind: "step", id: a }));
        },
        lu = (a) => {
          let d =
            Ma[a] ||
            (M && (M.kind === "step" || M.kind === "courses") ? (M.kind === "step" ? M.id : M.stepId) : "associate");
          // Rev 52: opening a program's course map also marks that program chosen for its step (Rev 42), so the path step shows the program and its "Up to N units" CPL count.
          // The card click and the "Open courses" link both call this, so the two paths stay identical.
          let chosenStep = Ma[a];
          chosenStep && Yp((m) => ({ ...m, [chosenStep]: a }));
          kt({ kind: "courses", stepId: d, progId: a });
        },
        C1 = () => kt((a) => (a && a.kind === "whole" ? null : { kind: "whole" })),
        S1 = () => kt({ kind: "about" }),
        w1 = () => kt((a) => (a && a.kind === "adopt" ? null : { kind: "adopt" })),
        P1 = (a) => Xe(() => Uc((d) => (d === a ? null : a))),
        k1 = () => Xe(() => Uc(null)),
        to = (a, d) =>
          React.createElement(
            "button",
            {
              type: "button",
              "data-clep-link": a ? "first" : "later",
              "data-clep-at": d,
              "aria-expanded": Gc === d ? "true" : "false",
              onClick: () => P1(d),
              style: J,
            },
            a ? mm : ym,
          ),
        no = (a) =>
          Gc === a ? React.createElement("div", { "data-ms-inline": a, style: { marginTop: 8 } }, D1()) : null,
        cu = (a) => {
          let d = Ma[a];
          d && Yp((m) => ({ ...m, [d]: a }));
        },
        Ya = () => kt(null),
        T1 = () => {
          M && M.kind === "courses" ? kt({ kind: "step", id: M.stepId }) : Ya();
        },
        uu = () => {
          Ya();
          let a = jc.current;
          a && typeof a.scrollIntoView == "function" && a.scrollIntoView({ block: "start", behavior: "smooth" });
        },
        w2 = _t ? { progs: _i, adult: [], all: !0, name: "Cerritos College" } : n,
        Ja = (_t ? _i : n.progs.concat(n.adult))
          .filter((a) => Gp(a, N))
          .slice()
          .sort((a, d) => {
            if (N === "adult" && bn.key === "title") {
              let m = (w) => (w.title.indexOf("Welding / Metal Fabrication") === 0 ? 0 : 1),
                S = Fi(m(a), m(d), "asc");
              if (S) return S;
            }
            return Fi(vp(a, bn.key), vp(d, bn.key), bn.dir);
          }),
        qa = _t ? mp({ ...n, all: !0, progs: _i, adult: n.adult, name: "Cerritos College" }) : o,
        du = (qa.find((a) => a[0] === N) || qa[0] || ["", "", 0])[2],
        E1 = (() => {
          let a = Ja.length;
          if (N === "adult") {
            let m = a === 1 ? "adult school program" : "adult school programs";
            return "Showing " + a + " " + m + " from the Partnership for Adult Academic and Career Education.";
          }
          let d =
            "Showing " +
            a +
            " of the " +
            du +
            " Cerritos College " +
            (du === 1 ? "program" : "programs") +
            (i || _t ? "" : " matching " + n.name);
          return (
            N === "adopt" &&
              (d +=
                ". Could adopt means a program has a course another college already awards credit for prior learning, and Cerritos College could adopt that credit"),
            d + "."
          );
        })(),
        I1 = (a) => (a.name + " " + a.issuer + " " + a.course).toLowerCase(),
        fu = (a) => {
          let d = B.trim().toLowerCase();
          return (
            (W === "here" ? a.status.indexOf("Earns") === 0 : W === "added" ? a.status === "Could be added" : !0) &&
            (!d || I1(a).indexOf(d) >= 0)
          );
        },
        Xn = _t ? dt.slice() : s,
        ro = Xn.filter((a) => a.status === "Could be added" && fu(a))
          .slice()
          .sort((a, d) => {
            let m = Fi(bp(a), bp(d), "desc");
            return m || Fi(a.name, d.name, "asc");
          }),
        pu = Xn.filter((a) => fu(a) && a.status !== "Could be added")
          .slice()
          .sort((a, d) => Fi(Ap(a, $i.key), Ap(d, $i.key), $i.dir)),
        pt = E && A.trim() ? jn.filter((a) => Wa(a.name + " " + a.id + " " + a.top4).indexOf(Wa(A)) >= 0) : jn,
        hu = () => {
          (b(!1),
            L(!0),
            u(
              Math.max(
                0,
                jn.findIndex((a) => a.id === e),
              ),
            ),
            window.requestAnimationFrame(() => {
              p.current && p.current.select();
            }));
        };
      (St(() => {
        (y(n.name), b(!1));
        let a = window.requestAnimationFrame(() => {
          p.current && document.activeElement === p.current && p.current.select();
        });
        return () => window.cancelAnimationFrame(a);
      }, [e]),
        St(() => {
          W === "added" && c === 0 && xe("all");
        }, [W, c]),
        St(() => {
          try {
            document.title = Mp(n);
          } catch {}
        }, [e]),
        St(() => {
          r || qi(!0);
        }, [r]));
      let Gr = (a) => {
          (Xe(() => {
            (t(a),
              kt(null),
              Z(""),
              xe("all"),
              R(""),
              Ji({}),
              Cn(null),
              qi(!Ra(a).iron),
              _c(!1),
              zc(!1),
              y(Ra(a).name),
              b(!1),
              L(!1),
              u(-1));
          }),
            p.current &&
              typeof document < "u" &&
              document.activeElement !== p.current &&
              p.current.focus({ preventScroll: !0 }));
        },
        x1 = (a) => {
          let d = pt.length;
          if (a.key === "ArrowDown") {
            if ((a.preventDefault(), !k)) {
              (L(!0),
                u(
                  Math.max(
                    0,
                    pt.findIndex((m) => m.id === e),
                  ),
                ));
              return;
            }
            u((m) => (d ? (m + 1) % d : -1));
          } else if (a.key === "ArrowUp") {
            if ((a.preventDefault(), !k)) {
              (L(!0),
                u(
                  Math.max(
                    0,
                    pt.findIndex((m) => m.id === e),
                  ),
                ));
              return;
            }
            u((m) => (d ? (m <= 0 ? d - 1 : m - 1) : -1));
          } else if (a.key === "Home" && k) (a.preventDefault(), u(d ? 0 : -1));
          else if (a.key === "End" && k) (a.preventDefault(), u(d ? d - 1 : -1));
          else if (a.key === "Enter") {
            if (k && f >= 0 && pt[f]) {
              (a.preventDefault(), Gr(pt[f].id));
              return;
            }
            let m = Rp(A);
            if (m) {
              (a.preventDefault(), Gr(m.id));
              return;
            }
            d === 1 && (a.preventDefault(), Gr(pt[0].id));
          } else a.key === "Escape" && k && (a.preventDefault(), L(!1), y(n.name), b(!1), u(-1));
        },
        Xa = d2,
        Za = (a) => a.map((d) => d.w + "fr").join(" "),
        gu = (a, d, m) =>
          React.createElement(
            "div",
            {
              style: {
                display: "grid",
                gridTemplateColumns: Za(a),
                gap: 0,
                background: g.head,
                borderBottom: "1px solid rgba(0,71,171,0.22)",
              },
            },
            a.map((S, w) => {
              let D = () => m({ key: S.key, dir: d.key === S.key && d.dir === "asc" ? "desc" : "asc" });
              return React.createElement(
                "div",
                {
                  key: S.key,
                  role: "button",
                  tabIndex: 0,
                  "aria-label": "Sort by " + S.label,
                  onClick: D,
                  onKeyDown: Fr(D),
                  style: {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: w === 0 ? "flex-start" : "center",
                    textAlign: w === 0 ? "left" : "center",
                    padding: "6px 8px",
                    minHeight: 30,
                    boxSizing: "border-box",
                    cursor: "pointer",
                    fontFamily: O,
                    fontSize: H,
                    fontWeight: 700,
                    color: g.seal,
                  },
                },
                React.createElement(
                  "span",
                  { style: { position: "relative" } },
                  S.label,
                  d.key === S.key
                    ? React.createElement(
                        "span",
                        { style: { position: "absolute", left: "100%", marginLeft: 4, top: 0, whiteSpace: "nowrap" } },
                        d.dir === "asc" ? "\u2191" : "\u2193",
                      )
                    : null,
                ),
              );
            }),
          ),
        L1 = () => {
          let a = [{ label: "Your path", go: uu }];
          return (
            M &&
              (M.kind === "about"
                ? a.push({ label: "About this data", go: null })
                : M.kind === "whole"
                  ? a.push({ label: "Show me the whole pathway", go: null })
                  : M.kind === "adopt"
                    ? a.push({ label: "Could adopt", go: null })
                    : M.kind === "step"
                      ? a.push({ label: Ka(M.id), go: null })
                      : M.kind === "courses" &&
                        (a.push({ label: Ka(M.stepId), go: () => kt({ kind: "step", id: M.stepId }) }),
                        a.push({ label: v1(M.progId), go: null }))),
            a
          );
        },
        mu = () => (M && M.kind === "courses" ? "\u2190 Back 1 step: " + Ka(M.stepId) : ""),
        R1 = (a, d) => {
          let m = L1();
          return React.createElement(
            "div",
            {
              "data-path-section": M ? M.kind : void 0,
              "data-section-step": d || void 0,
              "data-section-prog": M && M.kind === "courses" ? M.progId : void 0,
              role: "region",
              "aria-label": "Path section",
              style: {
                marginTop: 16,
                padding: "16px 18px 22px",
                background: g.white,
                border: "1px solid " + g.border,
                borderRadius: 8,
                minWidth: 0,
              },
            },
            React.createElement(
              "div",
              { "data-trail": "true", style: { ...Sn, marginBottom: 8 } },
              m.map((S, w) =>
                React.createElement(
                  "span",
                  { key: w },
                  w ? " \u203A " : "",
                  S.go
                    ? React.createElement("button", { type: "button", onClick: S.go, style: J }, S.label)
                    : React.createElement("span", null, S.label),
                ),
              ),
            ),
            React.createElement(
              "div",
              {
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  gap: "8px 16px",
                  marginTop: 8,
                  marginBottom: 12,
                },
              },
              mu()
                ? React.createElement(
                    "button",
                    { type: "button", "data-back-step": "true", onClick: T1, style: J },
                    mu(),
                  )
                : null,
              React.createElement(
                "button",
                { type: "button", "data-back-top": "true", onClick: uu, style: J },
                "\u2191 Back to top: Your path",
              ),
              React.createElement(
                "button",
                { type: "button", "data-section-close": "true", onClick: Ya, style: J },
                "Close",
              ),
            ),
            a,
          );
        },
        M1 = (a) =>
          React.createElement(
            "div",
            { "data-ge-block": a, style: { marginTop: 16 } },
            React.createElement("div", { style: j }, "Local general education pattern"),
            a === "bachelor"
              ? React.createElement(
                  "div",
                  { style: { ...T, marginTop: 6 } },
                  "Lower division, 24 units. A completed local general education pattern is required before admission to the upper division.",
                )
              : React.createElement(
                  "div",
                  { style: { ...T, marginTop: 6 } },
                  "24 units. These areas and units are listed on the bachelor's course map. They are not in the A.S. record, which lists only the 34-to-38-unit major.",
                ),
            React.createElement(
              "div",
              { "data-clep-line": "ge", style: { ...T, marginTop: 6 } },
              "12 units can be met by ",
              to(!0, "associate-ge"),
              ".",
            ),
            no("associate-ge"),
            React.createElement(Lc, {
              rows: Ft,
              prefix: "ge-" + a,
              openTip: $n,
              setOpenTip: Cn,
              cvcPanel: me,
              setCvcPanel: Or,
              cplChip: (d, m) => zt("course:" + d.code + "-" + m, "CPL: the meaning of this mark on " + d.code, Gt),
            }),
            a === "bachelor"
              ? React.createElement(
                  "div",
                  { "data-ud-ge": "true", style: { marginTop: 12 } },
                  React.createElement("div", { style: j }, "Upper-division general education"),
                  React.createElement(
                    "div",
                    { style: { ...T, marginTop: 6 } },
                    "At least 9 units, inside the 60 upper-division units. Title 5, effective August 2025, requires this inside the bachelor's at least 40 upper-division units. The live course map lists a 9-unit placeholder and does not mark which courses they are.",
                  ),
                )
              : null,
            React.createElement(
              "div",
              {
                style: {
                  marginTop: 12,
                  padding: "8px 10px",
                  border: "1px dashed " + g.borderStrong,
                  borderRadius: 6,
                  background: g.subtle,
                },
              },
              React.createElement("div", { style: j }, "Missing from the data"),
              React.createElement(
                "ul",
                { style: { margin: "4px 0 0", paddingLeft: 18 } },
                a === "associate"
                  ? React.createElement(
                      React.Fragment,
                      null,
                      React.createElement(
                        "li",
                        { style: T },
                        "The general education and electives that bring the A.S. to 60 units are not in the A.S. record; the B.S. course map lists them.",
                      ),
                      React.createElement(
                        "li",
                        { style: T },
                        "Western Civilization I and II can count toward Area 3 or Area 4, but one exam meets only one area.",
                      ),
                    )
                  : React.createElement(
                      React.Fragment,
                      null,
                      React.createElement(
                        "li",
                        { style: T },
                        "The live course map lists 9 units of upper-division general education and does not mark which courses they are.",
                      ),
                      React.createElement(
                        "li",
                        { style: T },
                        "The live course map does not name terms for years 3 and 4; it lists the 23 courses in the order the regional record schedules them.",
                      ),
                      React.createElement(
                        "li",
                        { style: T },
                        "Western Civilization I and II can count toward Area 3 or Area 4, but one exam meets only one area.",
                      ),
                    ),
              ),
            ),
          ),
        yu = (a) => a.filter((d) => Ui[d]).map((d) => Ui[d]),
        B1 = (a) => {
          let d = Te(a),
            m = Un[a] || [];
          return React.createElement(
            "div",
            null,
            React.createElement("div", { style: { ...j, marginTop: 4 } }, d.stage),
            React.createElement("div", { style: { ...T, marginTop: 4 } }, d.name),
            React.createElement("div", { style: { ...T, marginTop: 8 } }, d.what),
            React.createElement("div", { style: { ...T, marginTop: 6 } }, Pn(d.amount)),
            d.credit ? React.createElement("div", { style: { ...T, marginTop: 6 } }, Pn(d.credit)) : null,
            a === "bachelor"
              ? React.createElement(
                  "div",
                  { "data-courses-of": "bsup", style: { marginTop: 12 } },
                  (() => {
                    let S = Pt.find((D) => D.id === "bs");
                    if (!S)
                      return React.createElement(
                        "div",
                        {
                          "data-conf-face": "bsup",
                          "data-conf-score": "none",
                          style: { ...T, color: g.muted, marginTop: 8 },
                        },
                        "Confidence not scored yet",
                      );
                    let w = vn(S);
                    return React.createElement(
                      "div",
                      {
                        "data-conf-face": "bsup",
                        "data-conf-score": String(w.score),
                        "aria-label": "Confidence in completeness and accuracy: " + w.score,
                        style: { marginTop: 8, maxWidth: 320 },
                      },
                      React.createElement(
                        "div",
                        { style: { ...T, color: g.body } },
                        "Confidence in completeness and accuracy: ",
                        w.score,
                      ),
                      React.createElement(
                        "div",
                        {
                          style: {
                            marginTop: 4,
                            width: "100%",
                            height: 8,
                            borderRadius: re,
                            background: "rgba(28,28,26,0.08)",
                            border: "1px solid " + g.border,
                            overflow: "hidden",
                            boxSizing: "border-box",
                          },
                          "aria-hidden": "true",
                        },
                        React.createElement("span", {
                          "data-conf-fill": "true",
                          style: {
                            display: "block",
                            height: "100%",
                            width: w.score + "%",
                            background: g.seal,
                            borderRadius: re,
                          },
                        }),
                      ),
                    );
                  })(),
                  Rr.bsup ? React.createElement("div", { style: { ...T, marginTop: 6 } }, Pn(Rr.bsup)) : null,
                  ct.bsup.notes.map((S, w) => React.createElement("div", { key: w, style: { ...T, marginTop: 6 } }, S)),
                  React.createElement("div", { "data-bs-courses": "true", style: { marginTop: 12 } }, Qa([Bc])),
                  React.createElement(
                    "div",
                    { "data-ge-block": "bachelor", style: { marginTop: 12 } },
                    React.createElement("div", { "data-ud-ge": "true" }, Qa([Nc])),
                    React.createElement(
                      "div",
                      { "data-clep-line": "ge", style: { ...T, marginTop: 4, marginBottom: 4 } },
                      "12 units can be met by ",
                      to(!0, "bachelor-ge"),
                      ".",
                    ),
                    no("bachelor-ge"),
                    React.createElement(
                      "section",
                      {
                        "aria-label": "Local general education pattern",
                        "data-local-ge-areas": "true",
                        style: {
                          background: g.white,
                          border: "1px solid " + g.border,
                          borderRadius: re,
                          marginBottom: 12,
                          minWidth: 0,
                        },
                      },
                      React.createElement(
                        "header",
                        {
                          style: {
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "baseline",
                            gap: "6px 12px",
                            padding: "10px 14px",
                            borderBottom: "1px solid " + g.border,
                          },
                        },
                        React.createElement(
                          "h4",
                          {
                            style: {
                              margin: 0,
                              fontFamily: O,
                              fontSize: H,
                              fontWeight: 700,
                              color: g.ink,
                              minWidth: 0,
                              flex: "1 1 240px",
                            },
                          },
                          "Local general education pattern",
                        ),
                        React.createElement(
                          "span",
                          { style: { fontFamily: O, fontSize: H, lineHeight: 1.5, color: g.muted } },
                          "All of these \xB7 24 units. Required before admission to the upper division.",
                        ),
                      ),
                      React.createElement(Lc, {
                        rows: Ft,
                        prefix: "lge",
                        openTip: $n,
                        setOpenTip: Cn,
                        cvcPanel: me,
                        setCvcPanel: Or,
                        cplChip: (S, w) =>
                          zt("course:" + S.code + "-" + w, "CPL: the meaning of this mark on " + S.code, Gt),
                      }),
                    ),
                  ),
                  ct.bsup.missing && ct.bsup.missing.length
                    ? React.createElement(
                        "div",
                        {
                          style: {
                            marginTop: 12,
                            padding: "8px 10px",
                            border: "1px dashed " + g.borderStrong,
                            borderRadius: 6,
                            background: g.subtle,
                          },
                        },
                        React.createElement("div", { style: j }, "Missing from the data"),
                        React.createElement(
                          "ul",
                          { style: { margin: "4px 0 0", paddingLeft: 18 } },
                          ct.bsup.missing.map((S, w) => React.createElement("li", { key: w, style: T }, S)),
                        ),
                      )
                    : null,
                  React.createElement(
                    "div",
                    { style: { marginTop: 12 } },
                    Ga("Open on the Cerritos Program Pathways Mapper", Ec("bsup"), "ppm"),
                  ),
                )
              : m.length
                ? React.createElement(
                    "div",
                    { style: { marginTop: 12 } },
                    React.createElement("div", { style: j }, "Programs at this step"),
                    m.length > 1
                      ? React.createElement("div", { "data-choose-line": a, style: { ...T, marginTop: 4 } }, A1(a))
                      : null,
                    zr(yu(m), "step-" + a, !1, "prog"),
                  )
                : null,
            a === "associate" ? M1(a) : null,
            a === "career"
              ? React.createElement(
                  "div",
                  { style: { marginTop: 12 } },
                  React.createElement("div", { style: j }, "Occupations on file"),
                  zr(
                    kc.map((S) => fp(S)),
                    "career-occ",
                    !1,
                    "occ",
                  ),
                )
              : null,
            a === "start"
              ? React.createElement(
                  "div",
                  { style: { marginTop: 8 } },
                  React.createElement(
                    "button",
                    {
                      type: "button",
                      "data-show-adult": "true",
                      "aria-expanded": Xi,
                      onClick: () => zc(!Xi),
                      style: J,
                    },
                    Xi
                      ? "Hide adult school programs"
                      : "Show adult school programs on file (" + (n.adult.length || Wr.length) + ")",
                  ),
                  Xi
                    ? React.createElement(
                        "div",
                        { style: { marginTop: 8 } },
                        (n.adult.length ? n.adult : Wr).map((S) =>
                          React.createElement(
                            "div",
                            { key: S.id, style: { ...T, padding: "4px 0", borderBottom: "1px solid " + g.border } },
                            S.title,
                            S.award ? " \xB7 " + S.award : "",
                            S.total ? " \xB7 " + S.total : "",
                          ),
                        ),
                      )
                    : null,
                )
              : null,
            a !== "bachelor" && d.missing.length
              ? React.createElement(
                  "div",
                  {
                    style: {
                      marginTop: 12,
                      padding: "8px 10px",
                      border: "1px dashed " + g.borderStrong,
                      borderRadius: 6,
                      background: g.subtle,
                    },
                  },
                  React.createElement("div", { style: j }, "Missing from the data"),
                  React.createElement(
                    "ul",
                    { style: { margin: "4px 0 0", paddingLeft: 18 } },
                    d.missing.map((S, w) => React.createElement("li", { key: w, style: T }, S)),
                  ),
                )
              : null,
          );
        },
        N1 = (a) => {
          let d = ct[a],
            m = Ui[a];
          return d
            ? React.createElement(
                "div",
                { "data-courses-of": a },
                React.createElement("div", { style: j }, su(a)),
                m && m.u ? React.createElement("div", { style: { ...T, marginTop: 4 } }, m.u) : null,
                d.credit ? React.createElement("div", { style: { ...T, marginTop: 6 } }, Pn(d.credit)) : null,
                Rr[a] ? React.createElement("div", { style: { ...T, marginTop: 6 } }, Pn(Rr[a])) : null,
                d.notes.map((S, w) => React.createElement("div", { key: w, style: { ...T, marginTop: 6 } }, S)),
                h1(d.cols) ? React.createElement("div", { style: { marginTop: 8 } }, p1()) : null,
                React.createElement("div", { style: { marginTop: 12 } }, Qa(d.cols)),
                a === "bsup"
                  ? React.createElement(
                      "div",
                      { "data-ge-block": "bachelor", style: { marginTop: 12 } },
                      React.createElement(
                        "div",
                        { "data-clep-line": "ge", style: { ...T, marginTop: 4, marginBottom: 4 } },
                        "12 units can be met by ",
                        to(!0, "bsup-ge"),
                        ".",
                      ),
                      no("bsup-ge"),
                      React.createElement(
                        "section",
                        {
                          "aria-label": "Local general education pattern",
                          "data-local-ge-areas": "true",
                          style: {
                            background: g.white,
                            border: "1px solid " + g.border,
                            borderRadius: re,
                            marginBottom: 12,
                            minWidth: 0,
                          },
                        },
                        React.createElement(
                          "header",
                          {
                            style: {
                              display: "flex",
                              flexWrap: "wrap",
                              alignItems: "baseline",
                              gap: "6px 12px",
                              padding: "10px 14px",
                              borderBottom: "1px solid " + g.border,
                            },
                          },
                          React.createElement(
                            "h4",
                            {
                              style: {
                                margin: 0,
                                fontFamily: O,
                                fontSize: H,
                                fontWeight: 700,
                                color: g.ink,
                                minWidth: 0,
                                flex: "1 1 240px",
                              },
                            },
                            "Local general education pattern",
                          ),
                          React.createElement(
                            "span",
                            { style: { fontFamily: O, fontSize: H, lineHeight: 1.5, color: g.muted } },
                            "All of these \xB7 24 units. Required before admission to the upper division.",
                          ),
                        ),
                        React.createElement(Lc, {
                          rows: Ft,
                          prefix: "lge",
                          openTip: $n,
                          setOpenTip: Cn,
                          cvcPanel: me,
                          setCvcPanel: Or,
                          cplChip: (S, w) =>
                            zt("course:" + S.code + "-" + w, "CPL: the meaning of this mark on " + S.code, Gt),
                        }),
                      ),
                    )
                  : null,
                d.missing && d.missing.length
                  ? React.createElement(
                      "div",
                      {
                        style: {
                          marginTop: 12,
                          padding: "8px 10px",
                          border: "1px dashed " + g.borderStrong,
                          borderRadius: 6,
                          background: g.subtle,
                        },
                      },
                      React.createElement("div", { style: j }, "Missing from the data"),
                      React.createElement(
                        "ul",
                        { style: { margin: "4px 0 0", paddingLeft: 18 } },
                        d.missing.map((S, w) => React.createElement("li", { key: w, style: T }, S)),
                      ),
                    )
                  : null,
                React.createElement(
                  "div",
                  { style: { marginTop: 12 } },
                  Ga("Open on the Cerritos Program Pathways Mapper", Ec(a), "ppm"),
                ),
              )
            : React.createElement("div", { style: T }, "A course map for this program is not on file.");
        },
        D1 = () =>
          React.createElement(
            "section",
            {
              "data-modernstates": "true",
              role: "region",
              "aria-label": "Modern States: free CLEP preparation and exam vouchers",
              style: {
                padding: "12px 16px 14px",
                background: g.subtle,
                border: "1px solid " + g.border,
                borderRadius: 8,
                minWidth: 0,
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "baseline",
                  justifyContent: "space-between",
                  gap: "4px 16px",
                },
              },
              React.createElement("div", { style: j }, "Modern States: free CLEP preparation and exam vouchers"),
              React.createElement(
                "button",
                { type: "button", "data-ms-close": "true", onClick: k1, style: J },
                "Close",
              ),
            ),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 8 } },
              "Modern States is a nonprofit that offers free online courses, taught by college professors, that prepare you for College-Level Examination Program (CLEP) exams. The courses are self-paced, and all required course materials, including digital textbooks and assessment resources, are free. Modern States provides 32 courses, one aligned with each existing CLEP exam.",
            ),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 8 } },
              "To earn a free CLEP exam voucher, you pass the quizzes in a Modern States course with an average of 75 percent, and score at least 75 percent on the course's final exam. If you do not reach 75 percent on your first try, you can take the quizzes and the final exam again. Anyone 13 and older may create a Modern States account, take the courses, and earn a voucher.",
            ),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 8 } },
              "The voucher covers the CLEP exam fee. Some test centers may charge an additional administration fee of their own, which you would pay separately. Modern States does not cover that test center fee.",
            ),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 8 } },
              "After you pass the final exam, a request step appears in your course. You press a button to request the voucher; no form is required. Most learners receive a voucher code by email within a few minutes, or within two business days if the request needs a manual review. You then register for the CLEP exam through the College Board, enter the voucher code, and take the exam at an approved testing center.",
            ),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 8 } },
              "To start, go to register.modernstates.org, create a free account, browse the courses, and enroll.",
            ),
            React.createElement(
              "div",
              { style: { marginTop: 12 } },
              React.createElement(
                "div",
                { style: j },
                "CLEP exams that appear on this path's local general education pattern",
              ),
              React.createElement(
                "ul",
                { style: { margin: "6px 0 0", paddingLeft: 18 } },
                Ft.filter((a) => a.note.indexOf("CLEP") === 0).map((a) =>
                  React.createElement(
                    "li",
                    { key: a.code, style: { ...T, marginTop: 4 } },
                    a.code,
                    ", ",
                    a.t,
                    ". ",
                    a.note,
                    ".",
                  ),
                ),
              ),
            ),
            React.createElement(
              "div",
              { style: { marginTop: 14, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 16px" } },
              React.createElement(
                "a",
                {
                  href: gm,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  "data-go-modernstates": "true",
                  "data-leave-link": "modernstates",
                  title: "Opens modernstates.org in a new tab",
                  "aria-label": "Go to Modern States (opens modernstates.org in a new tab)",
                  onClick: Kc("Modern States"),
                  style: { ...J, display: "inline-flex", alignItems: "center" },
                },
                "Go to Modern States",
                Qc(),
              ),
            ),
          ),
        W1 = () =>
          React.createElement(
            "div",
            { "data-adopt-list": "true" },
            React.createElement("div", { style: j }, "Could adopt"),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 8 } },
              "These are credit-for-prior-learning arrangements another college already uses for a course on this path. Cerritos College could adopt the same credit.",
            ),
            op.map((a) => {
              let d = !!Jp[a.id];
              return React.createElement(
                "div",
                {
                  key: a.id,
                  "data-adopt-item": a.id,
                  style: {
                    marginTop: 12,
                    padding: "10px 12px",
                    border: "1px solid " + g.border,
                    borderRadius: re,
                    background: g.white,
                  },
                },
                React.createElement("div", { style: j }, a.code, ". ", a.title),
                React.createElement(
                  "div",
                  { style: { ...T, marginTop: 4 } },
                  "Cerritos could adopt this from ",
                  a.college,
                  ".",
                ),
                a.units ? React.createElement("div", { style: { ...T, marginTop: 4 } }, a.units, ".") : null,
                a.evidence.length
                  ? React.createElement(
                      "div",
                      { style: { ...T, marginTop: 4 } },
                      "Evidence on file: ",
                      a.evidence.join("; "),
                      ".",
                    )
                  : React.createElement(
                      "div",
                      { style: { ...T, marginTop: 4 } },
                      "A credit recommendation or exhibit number is not on file.",
                    ),
                React.createElement(
                  "div",
                  { style: { marginTop: 6 } },
                  React.createElement(
                    "button",
                    {
                      type: "button",
                      "data-request-adopt": a.id,
                      onClick: () => qp((m) => ({ ...m, [a.id]: !m[a.id] })),
                      style: J,
                      "aria-expanded": d,
                    },
                    d ? "Hide adoption request" : "Request adoption",
                  ),
                ),
                d
                  ? React.createElement(
                      "div",
                      { "data-request-note": a.id, style: { ...T, marginTop: 6 } },
                      "In the live site this sends an adoption request to the college's CPL lead.",
                    )
                  : null,
              );
            }),
          ),
        O1 = () =>
          React.createElement(
            "div",
            null,
            React.createElement("div", { style: j }, "The whole map, from high school to the bachelor's degree"),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 6 } },
              "Each step on your path is listed here with the programs on file at that step.",
            ),
            zi.map((a) =>
              React.createElement(
                "div",
                { key: a.id, style: { marginTop: 16 } },
                React.createElement("div", { style: j }, a.stage),
                React.createElement("div", { style: { ...Sn, marginTop: 2 } }, a.name),
                Un[a.id] && Un[a.id].length ? zr(yu(Un[a.id]), "whole-" + a.id, !1, "prog") : null,
                a.id === "career"
                  ? zr(
                      kc.map((d) => fp(d)),
                      "whole-occ",
                      !1,
                      "occ",
                    )
                  : null,
              ),
            ),
            React.createElement(
              "div",
              { style: { marginTop: 12 } },
              Ga("Open on the Cerritos Program Pathways Mapper", Ec("ladder"), "ppm"),
            ),
          ),
        F1 = () =>
          React.createElement(
            "div",
            { "data-about": "true" },
            React.createElement("div", { style: j }, "About this data"),
            React.createElement(
              "div",
              { style: { ...T, marginTop: 6 } },
              "These notes say where the figures on this page come from and where the records are incomplete. Confidence scores used to appear as a column on the Programs list. They rate how complete and consistent the records are, on a scale of 0 to 100. The column is no longer on the list; the notes for each area stay here.",
            ),
            c2.map((a) =>
              React.createElement(
                "div",
                { key: a.id, style: { marginTop: 14 } },
                React.createElement("div", { style: j }, a.title),
                React.createElement("div", { style: { ...T, marginTop: 4 } }, a.summary),
                a.id === "confidence"
                  ? null
                  : React.createElement("div", { style: { marginTop: 6 } }, s2("about-" + a.id, l2(a.id), !0)),
              ),
            ),
          ),
        es = Zi ? 20 : 32;
      St(() => {
        let a = Vc.current;
        if (!a || !r) {
          $c(null);
          return;
        }
        let d = () => {
          let w = a.ownerDocument.defaultView || window;
          Xp(w.innerWidth <= 480);
          let D = [].slice.call(a.querySelectorAll("[data-path-step]")),
            z = a.getBoundingClientRect(),
            Ze = D.map((ht) => {
              let Ut = ht.getBoundingClientRect();
              return Ut.top - z.top + Ut.height / 2;
            });
          $c({ w: a.clientWidth, h: a.clientHeight, mids: Ze });
        };
        d();
        let m = null;
        typeof ResizeObserver < "u" && ((m = new ResizeObserver(() => d())), m.observe(a));
        let S = a.ownerDocument.defaultView || window;
        return (
          S.addEventListener("resize", d),
          () => {
            (m && m.disconnect(), S.removeEventListener("resize", d));
          }
        );
      }, [r, M, e, Zi, Kn, Yi]);
      let H1 = () => {
          if (!Ge || Ge.mids.length < 2) return null;
          let a = g.conn,
            d = Zi ? 8 : 12,
            m = es,
            S = 16,
            w = 18,
            D = 126.03,
            z = 72,
            Ze = S / 130,
            ht = w / 144,
            Ut = m - D * Ze,
            V = (Vt, $t, kn) =>
              React.createElement(
                "g",
                {
                  key: kn,
                  "data-path-pointer": "true",
                  transform: "translate(" + (Vt - D * Ze) + " " + ($t - z * ht) + ") scale(" + Ze + " " + ht + ")",
                },
                React.createElement("path", {
                  d: "M126.0 0.0 L129.9 143.2 L84.5 71.9 L0.0 68.2 Z",
                  fill: "none",
                  stroke: a,
                  strokeWidth: "8",
                  strokeLinejoin: "round",
                  transform:
                    "translate(" +
                    xa.cx +
                    " " +
                    xa.cy +
                    ") rotate(" +
                    hm +
                    ") translate(" +
                    -xa.ax +
                    " " +
                    -xa.ay +
                    ")",
                }),
              ),
            jt = Ge.mids[0],
            Zn = Zi ? 3 : 3.5,
            Ur = m - Zn,
            io = "M " + d + " " + jt + " L " + d + " " + Ge.mids[Ge.mids.length - 1],
            ts = "M " + d + " " + jt + " L " + Ur + " " + jt,
            oo = Ge.mids
              .slice(1)
              .map((Vt, $t) =>
                React.createElement(
                  "g",
                  { key: $t, "data-path-elbow": String($t + 2) },
                  React.createElement("path", {
                    d: "M " + d + " " + Vt + " L " + Ut + " " + Vt,
                    fill: "none",
                    stroke: a,
                    strokeWidth: "1.25",
                    strokeLinecap: "square",
                  }),
                  V(m, Vt, "ptr-" + ($t + 2)),
                ),
              );
          return React.createElement(
            "svg",
            {
              "data-path-connector": "true",
              "aria-hidden": "true",
              width: Ge.w,
              height: Ge.h,
              viewBox: "0 0 " + Ge.w + " " + Ge.h,
              style: {
                position: "absolute",
                left: 0,
                top: 0,
                width: Ge.w,
                height: Ge.h,
                pointerEvents: "none",
                overflow: "visible",
                zIndex: 1,
              },
            },
            React.createElement("path", {
              d: io,
              fill: "none",
              stroke: a,
              strokeWidth: "1.25",
              strokeLinecap: "square",
            }),
            React.createElement("path", {
              d: ts,
              fill: "none",
              stroke: a,
              strokeWidth: "1.25",
              strokeLinecap: "square",
            }),
            React.createElement("circle", { "data-path-dot": "true", cx: Ur, cy: jt, r: Zn, fill: a }),
            oo,
          );
        },
        _1 = (a) => {
          let d = !!(M && ((M.kind === "step" && M.id === a.id) || (M.kind === "courses" && M.stepId === a.id))),
            m = Kn[a.id],
            S = m ? Hp(m) : Zm(a.id),
            w = m ? Fa(m) : e2(a.id),
            D = _r ? mn(w.filter((V) => eo[V])) : 0,
            z = _r && D > 0 ? D : S,
            Ze = z > 0,
            ht = Ze ? Xm(z) : "",
            Ut = a.stage + ". " + (m ? yp(m) : a.name) + (ht ? ". " + ht : "");
          return React.createElement(
            "button",
            {
              key: a.id,
              type: "button",
              "data-path-step": a.id,
              "data-path-chosen": m || void 0,
              "data-path-cpl-units": Ze ? String(z) : void 0,
              "aria-pressed": d,
              "aria-label": Ut,
              onClick: () => b1(a.id),
              style: {
                display: "flex",
                flexWrap: "wrap",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap: "4px 12px",
                width: "100%",
                boxSizing: "border-box",
                textAlign: "left",
                cursor: "pointer",
                padding: "10px 12px",
                margin: 0,
                border: "1px solid " + (d ? g.gold : g.border),
                borderRadius: re,
                background: d ? g.goldSoft : g.white,
                fontFamily: O,
                color: g.body,
                minHeight: 44,
                ...eu(d, l1(a.id)),
              },
            },
            React.createElement(
              "span",
              { style: { flex: "1 1 160px", minWidth: 0 } },
              React.createElement("span", { style: { ...j, display: "block" } }, a.stage),
              React.createElement("span", { style: { ...T, display: "block" } }, m ? yp(m) : a.name),
            ),
            Ze
              ? React.createElement(
                  "span",
                  {
                    "data-path-cpl-line": a.id,
                    style: {
                      ...T,
                      flex: "0 1 auto",
                      display: "inline-flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      justifyContent: "flex-end",
                      gap: "4px 8px",
                      paddingTop: 2,
                      color: g.body,
                      textAlign: "right",
                    },
                  },
                  React.createElement("span", null, ht),
                  f1(),
                )
              : null,
          );
        },
        z1 = () => {
          if (!me) return null;
          let a = km(me.id);
          return React.createElement(
            "aside",
            {
              "data-cvc-sidebar": me.code,
              role: "dialog",
              "aria-label": "California Virtual Campus: " + me.code,
              style: {
                position: "fixed",
                top: 0,
                right: 0,
                bottom: 0,
                width: "min(100%, 520px)",
                zIndex: 60,
                background: g.white,
                borderLeft: "1px solid " + g.borderStrong,
                boxShadow: "-6px 0 18px rgba(28,28,26,0.16)",
                display: "flex",
                flexDirection: "column",
                boxSizing: "border-box",
                fontFamily: O,
                fontSize: H,
                lineHeight: 1.5,
                color: g.body,
              },
            },
            React.createElement(
              "div",
              {
                style: {
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "space-between",
                  gap: 12,
                  padding: "12px 16px",
                  borderBottom: "1px solid " + g.border,
                },
              },
              React.createElement(
                "div",
                { style: { minWidth: 0 } },
                React.createElement("div", { style: { ...j } }, "California Virtual Campus"),
                React.createElement(
                  "div",
                  { style: T },
                  React.createElement("span", { style: { color: g.ink, fontWeight: 700 } }, me.code),
                  " ",
                  me.title,
                ),
              ),
              React.createElement(
                "button",
                {
                  type: "button",
                  "data-cvc-sidebar-close": "true",
                  onClick: () => Or(null),
                  style: { ...J, flex: "0 0 auto" },
                },
                "Close",
              ),
            ),
            React.createElement(
              "div",
              {
                "data-cvc-frame-fallback": "true",
                style: {
                  flex: "1 1 auto",
                  minHeight: 0,
                  overflow: "auto",
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                },
              },
              React.createElement("div", { style: T }, "CVC can't be shown here."),
              React.createElement(
                "div",
                { style: T },
                "This page cannot show another website inside it, so the CVC course page is not framed here. Use Go to CVC below to open it in a new tab.",
              ),
            ),
            React.createElement(
              "div",
              {
                style: {
                  padding: "12px 16px",
                  borderTop: "1px solid " + g.border,
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "6px 16px",
                },
              },
              React.createElement(
                "a",
                {
                  href: a,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  "data-go-cvc": "true",
                  "data-leave-link": "cvc",
                  title: "Opens search.cvc.edu in a new tab",
                  "aria-label": "Go to CVC: " + me.code + " (opens search.cvc.edu in a new tab)",
                  onClick: Kc("CVC"),
                  style: { ...J, display: "inline-flex", alignItems: "center" },
                },
                "Go to CVC",
                Qc(),
              ),
            ),
          );
        };
      return React.createElement(
        "div",
        {
          "data-page-bg": "catalog",
          "data-rev": "52",
          style: {
            fontFamily: O,
            color: g.body,
            backgroundColor: Sp,
            backgroundImage: dm,
            border: "1px solid " + g.border,
            borderRadius: 12,
            overflow: "hidden",
            fontSize: H,
            lineHeight: 1.5,
          },
        },
        React.createElement(
          "style",
          null,
          ".cplpw-opencard{transition:background-color 80ms ease}.cplpw-opencard:hover{background-color:#F7F5F1 !important}.cplpw-opencard:active{background-color:#E6EEF7 !important}.cplpw-opencard:focus{outline:none}.cplpw-opencard:focus-visible{outline:2px solid #002F6D;outline-offset:2px}.cplpw-whole-path{display:inline-block;margin:0;padding:4px 12px;border:0;border-radius:6px;background:" +
            g.seal +
            ";color:" +
            g.white +
            ";font-family:" +
            O +
            ";font-size:" +
            H +
            "px;font-weight:400;line-height:1.5;text-decoration:none;cursor:pointer;vertical-align:middle}.cplpw-whole-path:focus{outline:none}.cplpw-whole-path:focus-visible{outline:2px solid " +
            g.gold +
            ";outline-offset:2px;box-shadow:0 0 0 2px " +
            g.white +
            "}.cplpw-whole-path:active{background:" +
            g.sealPress +
            "}",
        ),
        React.createElement(
          "div",
          { ref: Zp, "data-shell": "true", style: { position: "relative" } },
          React.createElement(
            "div",
            { ref: Yn, "data-page-scroll": "true", style: { minHeight: 0 } },
            React.createElement(
              "div",
              {
                "data-page-width": "true",
                style: {
                  padding: "22px 22px 40px",
                  width: "100%",
                  maxWidth: "none",
                  margin: "0 auto",
                  boxSizing: "border-box",
                },
              },
              React.createElement(
                "div",
                { style: { display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "8px 16px" } },
                React.createElement(
                  "h1",
                  {
                    style: {
                      fontFamily: ep,
                      fontSize: fm,
                      fontWeight: 700,
                      color: g.ink,
                      margin: 0,
                      lineHeight: 1.2,
                      flex: "1 1 240px",
                      minWidth: 0,
                    },
                  },
                  r ? "Field Ironworker Supervisor" : n.name,
                ),
              ),
              React.createElement(
                "div",
                {
                  style: {
                    ...T,
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "baseline",
                    gap: "0 10px",
                    marginTop: 8,
                  },
                },
                React.createElement(
                  "span",
                  null,
                  r
                    ? "Bachelor of Science, 120 units. First cohort Spring 2027."
                    : n.progs.length +
                        (n.progs.length === 1 ? " Cerritos College program" : " Cerritos College programs") +
                        ", " +
                        n.adult.length +
                        " adult school " +
                        (n.adult.length === 1 ? "program" : "programs") +
                        " and " +
                        h +
                        (h === 1 ? " credential" : " credentials") +
                        " on file" +
                        (i ? "." : " for this area (Taxonomy of Programs code " + n.top4 + ")."),
                ),
                " ",
                React.createElement(
                  "button",
                  { type: "button", "data-about-link": "true", onClick: S1, style: J },
                  "About this data",
                ),
              ),
              React.createElement(
                "div",
                { style: { ...T, fontStyle: "italic", marginTop: 4 } },
                "This pathway is generated using collected and AI-curated instructional data and may be incomplete or incorrect. It is for exploration purposes only. Authoritative catalog and program requirements data is housed at each local college and district.",
              ),
              React.createElement(
                "div",
                {
                  "data-pathway-picker": "true",
                  style: {
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 8,
                    marginTop: 10,
                    position: "relative",
                    zIndex: 6,
                  },
                },
                React.createElement(
                  "label",
                  { style: { ...T, color: g.ink }, htmlFor: "cplpw-find" },
                  "Find a pathway",
                ),
                React.createElement(
                  "div",
                  { style: { position: "relative", flex: "0 1 340px", minWidth: 0 } },
                  React.createElement("input", {
                    id: "cplpw-find",
                    ref: p,
                    role: "combobox",
                    "aria-autocomplete": "list",
                    "aria-expanded": k,
                    "aria-controls": "cplpw-pathway-list",
                    "aria-activedescendant": k && f >= 0 && pt[f] ? "cplpw-opt-" + pt[f].id : void 0,
                    autoComplete: "off",
                    spellCheck: !1,
                    value: A,
                    placeholder: "Type a Cerritos College pathway",
                    onChange: (a) => {
                      (y(a.target.value), b(!0), L(!0), u(-1));
                    },
                    onFocus: hu,
                    onClick: hu,
                    onBlur: () => {
                      (L(!1), y(n.name), b(!1), u(-1));
                    },
                    onKeyDown: x1,
                    style: {
                      boxSizing: "border-box",
                      width: "100%",
                      fontFamily: O,
                      fontSize: H,
                      color: g.ink,
                      background: g.white,
                      border: "1px solid rgba(28,28,26,0.2)",
                      borderRadius: 4,
                      padding: "6px 28px 6px 10px",
                    },
                  }),
                  React.createElement(
                    "span",
                    {
                      "aria-hidden": "true",
                      style: {
                        position: "absolute",
                        right: 10,
                        top: "50%",
                        transform: "translateY(-50%)",
                        pointerEvents: "none",
                        color: g.muted,
                        fontSize: 10,
                        lineHeight: 1,
                      },
                    },
                    "\u25BE",
                  ),
                  k
                    ? React.createElement(
                        "ul",
                        {
                          id: "cplpw-pathway-list",
                          role: "listbox",
                          "aria-label": "Cerritos College pathways",
                          "data-pathway-list": "true",
                          onMouseDown: (a) => a.preventDefault(),
                          style: {
                            position: "absolute",
                            top: "100%",
                            left: 0,
                            right: 0,
                            maxHeight: 280,
                            overflowY: "auto",
                            margin: 0,
                            padding: "4px 0",
                            listStyle: "none",
                            background: g.white,
                            border: "1px solid " + g.borderStrong,
                            borderRadius: 4,
                            boxShadow: "0 8px 20px rgba(28,28,26,0.12)",
                            zIndex: 8,
                          },
                        },
                        pt.map((a, d) =>
                          React.createElement(
                            "li",
                            {
                              key: a.id,
                              id: "cplpw-opt-" + a.id,
                              role: "option",
                              "aria-selected": a.id === e,
                              "data-pathway-option": a.id,
                              "aria-label": a.name + " \xB7 " + gp(a),
                              onMouseDown: (m) => {
                                (m.preventDefault(), Gr(a.id));
                              },
                              style: {
                                ...T,
                                padding: "6px 10px",
                                cursor: "pointer",
                                background: d === f ? g.head : g.white,
                                color: g.ink,
                              },
                            },
                            React.createElement("span", null, a.name),
                            React.createElement(
                              "span",
                              { "data-pathway-meta": a.id, style: { ...T, color: g.muted } },
                              " \xB7 ",
                              gp(a),
                            ),
                          ),
                        ),
                        pt.length === 0
                          ? React.createElement(
                              "li",
                              { role: "presentation", style: { ...Sn, padding: "6px 10px" } },
                              "No Cerritos College pathway matches.",
                            )
                          : null,
                      )
                    : null,
                ),
                React.createElement("span", { style: Sn }, xp.length, " Cerritos College pathways"),
              ),
              React.createElement(
                "div",
                {
                  "data-billboard": "true",
                  style: {
                    marginTop: 8,
                    padding: "12px 16px",
                    background: g.white,
                    border: "1px solid " + g.border,
                    borderRadius: 8,
                  },
                },
                React.createElement(
                  "div",
                  { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 } },
                  React.createElement(
                    "div",
                    { style: { fontFamily: ep, fontSize: 24, fontWeight: 700, color: g.ink, lineHeight: 1.2 } },
                    i1,
                  ),
                  r || l ? zt("bill", "CPL: the meaning of credit for prior learning at Cerritos College", Gt) : null,
                ),
                r
                  ? null
                  : React.createElement(
                      "div",
                      { "data-billboard-note": "true", style: { ...T, marginTop: 10 } },
                      l
                        ? l +
                            (l === 1 ? " credential earns" : " credentials earn") +
                            " credit here" +
                            (i ? " at the college" : " for " + n.name) +
                            "."
                        : "No credential on file earns credit here" + (i ? "." : " for " + n.name + "."),
                    ),
                r
                  ? React.createElement(
                      "div",
                      {
                        style: {
                          display: "flex",
                          flexWrap: "wrap",
                          alignItems: "baseline",
                          gap: "6px 14px",
                          marginTop: 10,
                        },
                      },
                      React.createElement("span", { style: T }, "Check the credentials you hold"),
                      Object.keys(Yi).length
                        ? React.createElement("button", { type: "button", onClick: u1, style: e1 }, "Clear all")
                        : null,
                      _r
                        ? React.createElement(
                            "span",
                            { style: T },
                            $a
                              ? "You could earn up to " + $a + ($a === 1 ? " unit" : " units")
                              : "Units for the checked credentials are not on file",
                            ".",
                          )
                        : null,
                    )
                  : null,
                ja.length
                  ? React.createElement(
                      "div",
                      { style: { marginTop: 8, display: "flex", flexDirection: "column", gap: 6 } },
                      ja.map((a) => {
                        let d = nu(a);
                        return React.createElement(
                          "div",
                          { key: a.id },
                          React.createElement(
                            "label",
                            {
                              style: {
                                display: "flex",
                                flexWrap: "wrap",
                                alignItems: "baseline",
                                gap: "0 10px",
                                cursor: "pointer",
                              },
                            },
                            React.createElement("input", {
                              type: "checkbox",
                              checked: d === "all",
                              ref: (m) => {
                                m && (m.indeterminate = d === "some");
                              },
                              onChange: () => c1(a),
                              "aria-label": "Check " + a.name,
                              style: { flex: "0 0 auto", accentColor: g.seal },
                            }),
                            React.createElement("span", { style: T }, a.name),
                            a.issuer
                              ? React.createElement("span", { style: Sn, title: a.issuer }, o1(a.issuer, !1))
                              : null,
                            React.createElement("span", { style: T }, a.unitLabel),
                          ),
                        );
                      }),
                    )
                  : null,
                r && (wn === "bs" || wn === "cge" || wn === "as")
                  ? React.createElement(
                      "div",
                      { "data-clep-line": "billboard", style: { ...T, marginTop: 10 } },
                      "12 more general education units can be met by ",
                      to(!0, "billboard"),
                      ".",
                    )
                  : null,
                r && (wn === "bs" || wn === "cge" || wn === "as") ? no("billboard") : null,
              ),
              React.createElement(
                "div",
                { ref: jc, "data-your-path": "true", style: { marginTop: 18 } },
                r
                  ? React.createElement(
                      React.Fragment,
                      null,
                      React.createElement(
                        "div",
                        {
                          style: {
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "center",
                            gap: "8px 14px",
                            marginBottom: 8,
                          },
                        },
                        React.createElement("div", { style: j }, "Your path"),
                        React.createElement(
                          "button",
                          {
                            type: "button",
                            "data-whole-map": "true",
                            "data-whole-path": "true",
                            "aria-label": "Show me the whole pathway",
                            "aria-pressed": !!(M && M.kind === "whole"),
                            onClick: C1,
                            className: "cplpw-whole-path",
                          },
                          "Show me the whole pathway",
                        ),
                        zt("path-legend", "CPL: the meaning of this mark on the path", Gt),
                        op.length
                          ? React.createElement(
                              "button",
                              {
                                type: "button",
                                "data-adopt-chip": "true",
                                "aria-pressed": !!(M && M.kind === "adopt"),
                                "aria-label": "Could adopt",
                                onClick: w1,
                                style: {
                                  background: "none",
                                  border: "none",
                                  padding: 0,
                                  margin: 0,
                                  minHeight: 24,
                                  cursor: "pointer",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  color: g.seal,
                                },
                              },
                              React.createElement(
                                "span",
                                {
                                  className: "ul",
                                  "data-adopt-chip-face": "true",
                                  style: {
                                    display: "inline-flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    gap: 4,
                                    lineHeight: 1,
                                    height: wt,
                                    minHeight: wt,
                                    minWidth: Ot,
                                    flexShrink: 0,
                                    background: g.white,
                                    padding: "0 4px",
                                    borderRadius: re,
                                    boxSizing: "border-box",
                                    boxShadow:
                                      M && M.kind === "adopt" ? "0 0 0 1px " + g.seal : "0 0 0 1px " + g.border,
                                    fontFamily: O,
                                    fontSize: Hi,
                                    fontWeight: 400,
                                    color: g.seal,
                                  },
                                },
                                React.createElement(
                                  "svg",
                                  {
                                    width: "10",
                                    height: "10",
                                    viewBox: "0 0 10 10",
                                    "aria-hidden": "true",
                                    style: { display: "block", flex: "0 0 auto" },
                                  },
                                  React.createElement("rect", {
                                    x: "1",
                                    y: "1",
                                    width: "8",
                                    height: "8",
                                    rx: "1.5",
                                    fill: "none",
                                    stroke: g.seal,
                                    strokeWidth: "1",
                                  }),
                                  React.createElement("path", {
                                    d: "M5 3 v4 M3 5 h4",
                                    fill: "none",
                                    stroke: g.seal,
                                    strokeWidth: "1",
                                    strokeLinecap: "round",
                                  }),
                                ),
                                "Could adopt",
                              ),
                            )
                          : null,
                        Object.keys(Kn).length
                          ? React.createElement(
                              "span",
                              { "data-path-cpl-total": "true", style: T },
                              "CPL units possible on your path: ",
                              Math.round(mn(qe(Object.keys(Kn).map((a) => Fa(Kn[a])))) * 10) / 10,
                            )
                          : null,
                      ),
                      React.createElement(
                        "div",
                        { "data-path-intro": "true", style: { ...T, marginBottom: 10 } },
                        "Start from where you are, or choose your goal.",
                      ),
                      React.createElement(
                        "div",
                        {
                          ref: Vc,
                          "data-path-list": "true",
                          "data-path-indent": String(es),
                          style: {
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                            position: "relative",
                            paddingLeft: es,
                            boxSizing: "border-box",
                          },
                        },
                        H1(),
                        zi.map((a) =>
                          React.createElement(
                            "div",
                            { key: a.id, "data-path-stop": a.id, style: { position: "relative", zIndex: 2 } },
                            _1(a),
                          ),
                        ),
                      ),
                    )
                  : React.createElement(
                      "div",
                      { "data-path-notbuilt": "true", style: { marginTop: 4 } },
                      React.createElement("div", { style: j }, "Path to Completion and Career"),
                      React.createElement(
                        "div",
                        { style: { ...T, marginTop: 4 } },
                        i
                          ? "A step-by-step path for all Cerritos College programs is not built yet."
                          : "The path for " + n.name + " is not built yet.",
                        " This mock has a path, from start through apprenticeship, certificates, the associate degree, the bachelor's degree and career, for Iron and Steel only. ",
                        i
                          ? "This view lists every program and credential on file for the college."
                          : "For " + n.name + " it lists the programs and credentials on file for this area.",
                        " ",
                        za("Show the Iron and Steel path", () => Gr(Bp())),
                      ),
                    ),
              ),
              M
                ? R1(
                    M.kind === "about"
                      ? F1()
                      : M.kind === "whole"
                        ? O1()
                        : M.kind === "adopt"
                          ? W1()
                          : M.kind === "step"
                            ? B1(M.id)
                            : N1(M.progId),
                    M.kind === "step" ? M.id : M.kind === "courses" ? M.stepId : void 0,
                  )
                : null,
              React.createElement(
                "div",
                { style: { borderTop: "1px solid " + g.border, marginTop: 22, paddingTop: 14 } },
                Kp
                  ? React.createElement(
                      React.Fragment,
                      null,
                      React.createElement(
                        "div",
                        { style: { display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "8px 14px" } },
                        React.createElement(
                          "div",
                          { "data-pathways-heading": "true", style: j },
                          _t || i ? "All Cerritos College programs" : "Pathways matching " + n.name,
                        ),
                        r
                          ? React.createElement(
                              "button",
                              { type: "button", "data-hide-lists": "true", onClick: () => qi(!1), style: J },
                              "Hide programs and credentials",
                            )
                          : null,
                      ),
                      v
                        ? React.createElement(
                            "div",
                            {
                              "data-rec-strip": "true",
                              style: {
                                marginTop: 10,
                                background: g.white,
                                border: "1px solid " + g.borderStrong,
                                borderRadius: 10,
                                padding: "8px 12px",
                              },
                            },
                            React.createElement("div", { style: j }, "Credentials Cerritos College could add"),
                            React.createElement(
                              "div",
                              { style: { ...T, marginTop: 6 } },
                              "These " +
                                v +
                                " are the strongest of the " +
                                c +
                                " Cerritos College could add" +
                                (i || _t ? "" : " for " + n.name) +
                                ". Each has a statewide recommendation or a CPL-AI course match.",
                            ),
                            React.createElement(
                              "div",
                              { style: { marginTop: 6 } },
                              za("Show the credentials Cerritos College could add", () =>
                                Xe(() => {
                                  (I("Credentials"), xe("added"), R(""));
                                }),
                              ),
                            ),
                          )
                        : null,
                      React.createElement(
                        "div",
                        {
                          style: {
                            display: "flex",
                            flexWrap: "wrap",
                            alignItems: "flex-end",
                            gap: 4,
                            borderBottom: "1px solid " + g.border,
                            marginTop: 14,
                          },
                        },
                        Wm.map((a) =>
                          React.createElement(
                            "div",
                            {
                              key: a,
                              role: "tab",
                              "aria-selected": C === a,
                              tabIndex: 0,
                              onClick: () => Xe(() => I(a)),
                              onKeyDown: Fr(() => Xe(() => I(a))),
                              style: _a(C === a),
                            },
                            a,
                          ),
                        ),
                      ),
                      React.createElement(
                        "div",
                        { "data-tab-panel": "true" },
                        C === "Credentials"
                          ? React.createElement(
                              "div",
                              { style: { marginTop: 10 } },
                              React.createElement(
                                "label",
                                { htmlFor: "cplpw-find-cred", style: T },
                                "Find a credential",
                              ),
                              React.createElement(
                                "div",
                                null,
                                React.createElement("input", {
                                  id: "cplpw-find-cred",
                                  value: B,
                                  onChange: (a) => R(a.target.value),
                                  placeholder: "Find a credential",
                                  style: {
                                    fontFamily: O,
                                    fontSize: H,
                                    color: g.ink,
                                    background: g.white,
                                    border: "1px solid rgba(28,28,26,0.2)",
                                    borderRadius: 4,
                                    padding: "6px 10px",
                                    marginTop: 4,
                                    boxSizing: "border-box",
                                    width: "100%",
                                    maxWidth: 340,
                                  },
                                }),
                              ),
                            )
                          : null,
                        C === "Programs"
                          ? React.createElement(
                              React.Fragment,
                              null,
                              React.createElement(
                                "div",
                                {
                                  role: "tablist",
                                  "aria-label": "Program view",
                                  style: {
                                    display: "flex",
                                    flexWrap: "wrap",
                                    alignItems: "flex-end",
                                    gap: 4,
                                    marginTop: 10,
                                  },
                                },
                                qa.map((a) => {
                                  let d = N === a[0];
                                  return React.createElement(
                                    "div",
                                    {
                                      key: a[1],
                                      role: "tab",
                                      "aria-selected": d,
                                      tabIndex: 0,
                                      onClick: () => Xe(() => Z(a[0])),
                                      onKeyDown: Fr(() => Xe(() => Z(a[0]))),
                                      style: _a(d),
                                    },
                                    a[1],
                                    " (",
                                    a[2],
                                    ")",
                                  );
                                }),
                              ),
                              React.createElement(
                                "div",
                                { "data-showing-line": "true", style: { ...T, marginTop: 8 } },
                                E1,
                                i || _t
                                  ? null
                                  : React.createElement(
                                      React.Fragment,
                                      null,
                                      " ",
                                      React.createElement(
                                        "button",
                                        {
                                          type: "button",
                                          "data-see-all": "true",
                                          onClick: () =>
                                            Xe(() => {
                                              (_c(!0), Z(""));
                                            }),
                                          style: J,
                                        },
                                        "See all ",
                                        _i.length,
                                        " Cerritos programs",
                                      ),
                                    ),
                              ),
                              React.createElement(
                                "div",
                                {
                                  style: {
                                    marginTop: 6,
                                    border: "1px solid " + g.border,
                                    borderRadius: 6,
                                    overflow: "auto",
                                    background: g.white,
                                  },
                                },
                                gu(Xa, bn, jp),
                                Ja.map((a) => {
                                  let d = !!Hc[a.id],
                                    m = [a.title, a.award, a.total, a.courses, a.here, a.adopt, a.consider];
                                  return React.createElement(
                                    "div",
                                    {
                                      key: a.id,
                                      "data-prog-row": a.id,
                                      style: {
                                        display: "grid",
                                        gridTemplateColumns: Za(Xa),
                                        borderBottom: "1px solid " + g.border,
                                        alignItems: d ? "start" : "center",
                                      },
                                    },
                                    Xa.map((S, w) =>
                                      React.createElement(
                                        "div",
                                        {
                                          key: S.key,
                                          "data-prog-cell": S.key,
                                          style: {
                                            padding: "4px 8px",
                                            textAlign: w === 0 || w === 1 ? "left" : "center",
                                            minWidth: 0,
                                            overflow: "hidden",
                                            fontFamily: O,
                                            fontSize: H,
                                            color: g.body,
                                            lineHeight: 1.5,
                                          },
                                        },
                                        React.createElement(
                                          np,
                                          {
                                            open: d,
                                            bg: g.white,
                                            onToggle: () => Ki(a.id),
                                            lines: 1,
                                            showLess: w === 0,
                                          },
                                          w === 0
                                            ? React.createElement(
                                                "button",
                                                { type: "button", onClick: () => Ki(a.id), style: J },
                                                a.title,
                                              )
                                            : w === 1 && a.schoolFull
                                              ? React.createElement(
                                                  "span",
                                                  { title: a.schoolFull },
                                                  m[w] === null ? "" : String(m[w]),
                                                )
                                              : m[w] === null
                                                ? ""
                                                : String(m[w]),
                                        ),
                                      ),
                                    ),
                                    d && a.id && ct[a.id]
                                      ? React.createElement(
                                          "div",
                                          { style: { gridColumn: "1 / -1", padding: "4px 8px 10px" } },
                                          ru(a.id).map((S, w) => React.createElement("div", { key: w, style: T }, S)),
                                          ct[a.id]
                                            ? React.createElement(
                                                "div",
                                                { style: { marginTop: 4 } },
                                                za("Open courses", () => lu(a.id)),
                                              )
                                            : null,
                                        )
                                      : null,
                                  );
                                }),
                                Ja.length === 0
                                  ? React.createElement(
                                      "div",
                                      { style: { ...Sn, padding: "8px" } },
                                      "No programs match this view.",
                                    )
                                  : null,
                              ),
                            )
                          : React.createElement(
                              React.Fragment,
                              null,
                              React.createElement(
                                "div",
                                {
                                  role: "tablist",
                                  "aria-label": "Credential view",
                                  style: {
                                    display: "flex",
                                    flexWrap: "wrap",
                                    alignItems: "flex-end",
                                    gap: 4,
                                    marginTop: 10,
                                  },
                                },
                                [
                                  { id: "all", label: "All", n: Xn.length },
                                  {
                                    id: "here",
                                    label: "Earn credit here",
                                    n: Xn.filter((a) => a.status.indexOf("Earns") === 0).length,
                                  },
                                ]
                                  .concat(
                                    Xn.filter((a) => a.status === "Could be added").length
                                      ? [
                                          {
                                            id: "added",
                                            label: "Could be added",
                                            n: Xn.filter((a) => a.status === "Could be added").length,
                                          },
                                        ]
                                      : [],
                                  )
                                  .map((a) =>
                                    React.createElement(
                                      "div",
                                      {
                                        key: a.id,
                                        role: "tab",
                                        "aria-selected": W === a.id,
                                        tabIndex: 0,
                                        onClick: () => Xe(() => xe(a.id)),
                                        onKeyDown: Fr(() => Xe(() => xe(a.id))),
                                        style: _a(W === a.id),
                                      },
                                      a.label,
                                      " (",
                                      a.n,
                                      ")",
                                    ),
                                  ),
                              ),
                              ro.length
                                ? React.createElement(
                                    "div",
                                    { "data-add-cards": "true", style: { marginTop: 10 } },
                                    React.createElement(
                                      "div",
                                      { style: j },
                                      "Credentials Cerritos College could add (",
                                      ro.length,
                                      ")",
                                    ),
                                    React.createElement(
                                      "div",
                                      {
                                        "data-card-grid": "true",
                                        style: {
                                          display: "grid",
                                          gridTemplateColumns:
                                            "repeat(auto-fill, minmax(min(100%, " + Br + "px), 1fr))",
                                          gap: 12,
                                          padding: "12px 0",
                                          alignItems: "start",
                                          justifyContent: "stretch",
                                          width: "100%",
                                          boxSizing: "border-box",
                                        },
                                      },
                                      ro.map((a) => {
                                        let d = "add-card-" + a.name,
                                          m = !!Wc[d],
                                          S = lp(a.issuer);
                                        return React.createElement(
                                          "div",
                                          {
                                            key: a.name,
                                            "data-add-card": a.name,
                                            "data-rec-card": a.rec ? a.name : void 0,
                                            "data-card-grown": m ? "true" : "false",
                                            style: {
                                              boxSizing: "border-box",
                                              minHeight: tp,
                                              border: "1px solid " + g.border,
                                              borderRadius: re,
                                              padding: "10px 14px",
                                              background: g.white,
                                            },
                                          },
                                          React.createElement(
                                            "div",
                                            { style: { ...ft, color: g.ink, fontWeight: 700 } },
                                            a.name,
                                          ),
                                          a.issuer
                                            ? React.createElement(
                                                "div",
                                                { title: a.issuer, style: { ...ft, color: g.muted } },
                                                S,
                                              )
                                            : null,
                                          a.course
                                            ? React.createElement("div", { style: { ...ft, color: g.body } }, a.course)
                                            : null,
                                          React.createElement(
                                            "button",
                                            {
                                              type: "button",
                                              "data-card-details": d,
                                              "aria-expanded": m,
                                              onClick: () => Fc(d),
                                              style: { ...J, marginTop: 6 },
                                            },
                                            m ? "Hide details" : "Details",
                                          ),
                                          m
                                            ? React.createElement(
                                                "div",
                                                { "data-card-facts": d, style: { ...ft, color: g.body, marginTop: 6 } },
                                                "Another college already gives credit for this credential, and it lines up with a course Cerritos College already teaches.",
                                                a.rec ? " " + a.rec : "",
                                              )
                                            : null,
                                        );
                                      }),
                                    ),
                                  )
                                : null,
                              pu.length
                                ? React.createElement(
                                    "div",
                                    {
                                      style: {
                                        marginTop: 6,
                                        border: "1px solid " + g.border,
                                        borderRadius: 6,
                                        overflow: "auto",
                                        background: g.white,
                                      },
                                    },
                                    gu(La, $i, Vp),
                                    pu.map((a) => {
                                      let d = "cred:" + a.name,
                                        m = !!Hc[d],
                                        S = [a.name, a.issuer, a.status, a.course, a.units],
                                        w = a.status.indexOf("Earns") === 0;
                                      return React.createElement(
                                        "div",
                                        {
                                          key: a.name,
                                          "data-cred-row": a.name,
                                          style: {
                                            display: "grid",
                                            gridTemplateColumns: Za(La),
                                            borderBottom: "1px solid " + g.border,
                                            alignItems: m || !w ? "start" : "center",
                                          },
                                        },
                                        S.map((D, z) =>
                                          React.createElement(
                                            "div",
                                            {
                                              key: La[z].key,
                                              "data-cred-cell": La[z].key,
                                              style: {
                                                padding: "4px 8px",
                                                textAlign: z === 0 || z === 1 ? "left" : "center",
                                                minWidth: 0,
                                                overflow: "hidden",
                                                fontFamily: O,
                                                fontSize: H,
                                                color: g.body,
                                                lineHeight: 1.5,
                                              },
                                            },
                                            z === 2 && w
                                              ? React.createElement(
                                                  "span",
                                                  {
                                                    style: {
                                                      display: "inline-flex",
                                                      flexWrap: "nowrap",
                                                      alignItems: "center",
                                                      gap: 6,
                                                      justifyContent: "center",
                                                    },
                                                  },
                                                  zt(
                                                    "cred-cpl-" + a.name,
                                                    "CPL: the meaning of this mark on " + a.name,
                                                    Gt,
                                                  ),
                                                  React.createElement("span", null, a.status),
                                                )
                                              : React.createElement(
                                                  np,
                                                  {
                                                    open: m,
                                                    bg: g.white,
                                                    onToggle: () => Ki(d),
                                                    lines: 1,
                                                    showLess: z === 0,
                                                  },
                                                  z === 0
                                                    ? React.createElement(
                                                        "button",
                                                        { type: "button", onClick: () => Ki(d), style: J },
                                                        a.name,
                                                      )
                                                    : D === null
                                                      ? ""
                                                      : String(D),
                                                ),
                                          ),
                                        ),
                                        m
                                          ? React.createElement(
                                              "div",
                                              { style: { gridColumn: "1 / -1", padding: "4px 8px 10px" } },
                                              React.createElement("div", { style: T }, "Issuer: ", a.issuer),
                                              a.course
                                                ? React.createElement("div", { style: T }, "Course: ", a.course)
                                                : null,
                                              a.units ? React.createElement("div", { style: T }, Rc(a.units)) : null,
                                              a.rec ? React.createElement("div", { style: T }, a.rec) : null,
                                            )
                                          : null,
                                      );
                                    }),
                                  )
                                : ro.length === 0
                                  ? React.createElement(
                                      "div",
                                      { style: { ...Sn, padding: "8px" } },
                                      "None of these credentials match.",
                                    )
                                  : null,
                            ),
                      ),
                    )
                  : React.createElement(
                      "button",
                      { type: "button", "data-show-lists": "true", onClick: () => qi(!0), style: J },
                      "Show programs and credentials",
                    ),
              ),
            ),
          ),
          z1(),
          Qn
            ? React.createElement(
                "div",
                {
                  ref: Oc,
                  role: "status",
                  "aria-live": "polite",
                  "data-leave-note": Qn === "CVC" ? "cvc" : Qn === "Modern States" ? "modernstates" : "other",
                  style: {
                    position: "fixed",
                    left: 0,
                    right: 0,
                    width: "100%",
                    bottom: 12,
                    zIndex: 40,
                    pointerEvents: "none",
                    display: "flex",
                    justifyContent: "center",
                    padding: "0 16px",
                    boxSizing: "border-box",
                  },
                },
                React.createElement(
                  "div",
                  {
                    style: {
                      pointerEvents: "auto",
                      display: "flex",
                      flexWrap: "wrap",
                      alignItems: "center",
                      gap: 12,
                      maxWidth: "100%",
                      background: g.white,
                      color: g.ink,
                      border: "1px solid " + g.borderStrong,
                      borderRadius: 8,
                      padding: "8px 12px",
                      boxShadow: "0 6px 18px rgba(28,28,26,0.16)",
                      fontFamily: O,
                      fontSize: H,
                      lineHeight: 1.5,
                    },
                  },
                  React.createElement("span", null, Qn, " opened in a new tab. Your place here is saved."),
                  React.createElement(
                    "button",
                    {
                      type: "button",
                      "data-leave-note-dismiss": "true",
                      onClick: () => Qi(null),
                      style: { ...J, background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer" },
                    },
                    "Dismiss",
                  ),
                ),
              )
            : null,
        ),
      );
    }
    function y2() {
      let [e, t] = U(Bp),
        n = Ra(e),
        r = n.iron
          ? "The Cerritos College Field Ironworker Supervisor pathway, from high school and pre-apprenticeship through the bachelor's degree."
          : n.all
            ? "All Cerritos College programs and credentials on file. The step-by-step path is built for Iron and Steel only."
            : "The Cerritos College programs and credentials on file for " +
              n.name +
              ". The step-by-step path is built for Iron and Steel only.";
      return React.createElement(
        lm,
        { title: Mp(n), summary: r, width: "full" },
        React.createElement(m2, { pick: e, setPick: t }),
      );
    }
    ReactDOM.createRoot(document.getElementById("root")).render(React.createElement(y2));
  });
  var v2 = gt(() => {
    Zf();
    Up();
  });
  v2();
})();
/*! Bundled license information:

react/cjs/react.production.min.js:
  (**
   * @license React
   * react.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

scheduler/cjs/scheduler.production.min.js:
  (**
   * @license React
   * scheduler.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react-dom/cjs/react-dom.production.min.js:
  (**
   * @license React
   * react-dom.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
