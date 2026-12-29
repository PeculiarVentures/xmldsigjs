import { Convert, isDocument, XE, XmlError } from "xml-core";

import { Transform } from "../transform.js";
import { XmlSignature } from "../xml_names.js";

export class XmlDsigBase64Transform extends Transform {
  public override Algorithm = XmlSignature.AlgorithmNamespaces.XmlDsigBase64Transform;

  /**
   * Returns the output of the current XmlDsigBase64Transform object
   */
  public override GetOutput(): any {
    if (!this.innerXml) {
      throw new XmlError(XE.PARAM_REQUIRED, "innerXml");
    }
    // textContent of a Document is null
    const node = isDocument(this.innerXml) ? this.innerXml.documentElement : this.innerXml;
    return Convert.FromString(node?.textContent || "", "base64");
  }
}
